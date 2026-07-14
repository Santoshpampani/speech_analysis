const sdk = require('microsoft-cognitiveservices-speech-sdk');
const fs = require('fs-extra');

/**
 * Perform continuous pronunciation assessment on a WAV audio file.
 * Uses script-free (unscripted) mode by passing an empty string as the reference text.
 * 
 * @param {string} wavFilePath - Path to the converted 16kHz mono PCM WAV file.
 * @returns {Promise<Object>} - Aggregated pronunciation assessment results.
 */
const assessPronunciation = (wavFilePath) => {
  return new Promise((resolve, reject) => {
    try {
      if (!process.env.AZURE_SPEECH_KEY || !process.env.AZURE_REGION) {
        return reject(new Error('Azure Speech credentials (AZURE_SPEECH_KEY, AZURE_REGION) are missing in environment variables.'));
      }

      // Read audio file
      const audioBuffer = fs.readFileSync(wavFilePath);
      
      // Setup configurations
      const speechConfig = sdk.SpeechConfig.fromSubscription(
        process.env.AZURE_SPEECH_KEY,
        process.env.AZURE_REGION
      );
      speechConfig.speechRecognitionLanguage = 'en-US';

      const audioConfig = sdk.AudioConfig.fromWavFileInput(audioBuffer);

      // Create Pronunciation Assessment configuration
      // Reference text is empty string "" for unscripted assessment
      const pronConfig = new sdk.PronunciationAssessmentConfig(
        '',
        sdk.PronunciationAssessmentGradingSystem.HundredMark,
        sdk.PronunciationAssessmentGranularity.Phoneme,
        false // enableMiscue is false for unscripted assessment (since we don't have a baseline script)
      );
      
      // Enable Prosody assessment to analyze rhythm, stress, and intonation
      pronConfig.enableProsodyAssessment = true;

      // Initialize the speech recognizer
      const recognizer = new sdk.SpeechRecognizer(speechConfig, audioConfig);
      pronConfig.applyTo(recognizer);

      const segments = [];
      let timeoutId = null;

      // Listen for recognized speech events
      recognizer.recognized = (sender, event) => {
        if (event.result.reason === sdk.ResultReason.RecognizedSpeech) {
          const jsonResult = event.result.properties.getProperty(sdk.PropertyId.SpeechServiceResponse_JsonResult);
          console.log('Azure recognition JSON result:', jsonResult);
          if (jsonResult) {
            try {
              const parsed = JSON.parse(jsonResult);
              segments.push(parsed);
            } catch (err) {
              console.error('Error parsing Azure recognition JSON result:', err);
            }
          }
        }
      };

      // Listen for cancellation/errors
      recognizer.canceled = (sender, event) => {
        clearTimeout(timeoutId);
        if (event.reason !== sdk.CancellationReason.EndOfStream && event.reason !== sdk.CancellationReason.NoError) {
          reject(new Error(`Azure recognition canceled: ${event.errorDetails} (ErrorCode: ${event.errorCode})`));
        }
      };

      // Session stopped triggers when the EOF of the WAV file is reached
      recognizer.sessionStopped = (sender, event) => {
        clearTimeout(timeoutId);
        
        recognizer.stopContinuousRecognitionAsync(
          () => {
            recognizer.close();
            try {
              const aggregatedResult = aggregateResults(segments);
              resolve(aggregatedResult);
            } catch (err) {
              reject(err);
            }
          },
          (err) => {
            recognizer.close();
            reject(new Error(`Failed to stop recognition: ${err.message}`));
          }
        );
      };

      // Start recognition
      recognizer.startContinuousRecognitionAsync(
        () => {
          // Started successfully, set a safety timeout (e.g. 60 seconds) in case of hanging
          timeoutId = setTimeout(() => {
            recognizer.stopContinuousRecognitionAsync(() => {
              recognizer.close();
              reject(new Error('Azure speech assessment timed out after 60 seconds.'));
            });
          }, 60000);
        },
        (err) => {
          recognizer.close();
          reject(new Error(`Failed to start continuous recognition: ${err.message}`));
        }
      );

    } catch (err) {
      reject(err);
    }
  });
};

/**
 * Aggregates results from multiple recognized segments into a single report.
 * Calculates weighted scores by number of words.
 */
function aggregateResults(segments) {
  if (!segments || segments.length === 0) {
    throw new Error('Speech recognition completed, but no speech could be recognized. Please record in a quieter space and speak clearly.');
  }

  let fullTranscript = '';
  let allWords = [];
  
  let totalWordCount = 0;
  let sumAccuracy = 0;
  let sumFluency = 0;
  let sumCompleteness = 0;
  let sumProsody = 0;
  let segmentCount = 0;

  for (const segment of segments) {
    if (segment.RecognitionStatus !== 'Success' || !segment.NBest || segment.NBest.length === 0) {
      continue;
    }

    const nbest = segment.NBest[0];
    const pronAssess = nbest.PronunciationAssessment;
    const words = nbest.Words || [];

    if (!pronAssess) {
      continue;
    }

    const wordCount = words.length;
    if (wordCount === 0) {
      continue;
    }

    // Accumulate text
    if (segment.DisplayText) {
      fullTranscript += (fullTranscript ? ' ' : '') + segment.DisplayText;
    }

    // Accumulate word level detailed list
    allWords = allWords.concat(words);

    // Accumulate scores weighted by word count in this segment
    sumAccuracy += (pronAssess.AccuracyScore || 0) * wordCount;
    sumFluency += (pronAssess.FluencyScore || 0) * wordCount;
    sumCompleteness += (pronAssess.CompletenessScore || 0) * wordCount;
    sumProsody += (pronAssess.ProsodyScore || 0) * wordCount;
    totalWordCount += wordCount;
    segmentCount++;
  }

  if (totalWordCount === 0) {
    throw new Error('Speech recognition completed, but no pronunciation assessment data was available. Please ensure you are speaking English clearly.');
  }

  // Calculate averages
  const accuracy = Math.round(sumAccuracy / totalWordCount);
  const fluency = Math.round(sumFluency / totalWordCount);
  const completeness = Math.round(sumCompleteness / totalWordCount);
  const prosody = Math.round(sumProsody / totalWordCount);

  // User requested scoring methodology:
  // Accuracy - 40%, Fluency - 25%, Completeness - 20%, Prosody - 15%
  const pronunciationScore = Math.round(
    accuracy * 0.40 +
    fluency * 0.25 +
    completeness * 0.20 +
    prosody * 0.15
  );

  // Extract mistakes (ErrorType !== 'None')
  const mistakes = allWords
    .filter(w => w.PronunciationAssessment && w.PronunciationAssessment.ErrorType !== 'None')
    .map(w => ({
      word: w.Word,
      errorType: w.PronunciationAssessment.ErrorType,
      accuracyScore: Math.round(w.PronunciationAssessment.AccuracyScore || 0)
    }));

  return {
    transcript: fullTranscript,
    pronunciationScore,
    accuracy,
    fluency,
    completeness,
    prosody,
    words: allWords.map(w => ({
      word: w.Word,
      errorType: w.PronunciationAssessment ? w.PronunciationAssessment.ErrorType : 'None',
      accuracyScore: w.PronunciationAssessment ? Math.round(w.PronunciationAssessment.AccuracyScore || 0) : 0,
      phonemes: w.Phonemes ? w.Phonemes.map(p => ({
        phoneme: p.Phoneme,
        accuracyScore: p.PronunciationAssessment ? Math.round(p.PronunciationAssessment.AccuracyScore || 0) : 0
      })) : []
    })),
    mistakes
  };
}

module.exports = {
  assessPronunciation
};
