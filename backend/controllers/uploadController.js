const path = require('path');
const ffmpeg = require('fluent-ffmpeg');
const ffmpegStatic = require('ffmpeg-static');
const deleteAudio = require('../utils/deleteAudio');
const azureSpeechService = require('../services/azureSpeechService');
const geminiService = require('../services/geminiService');

// Set ffmpeg binary path
ffmpeg.setFfmpegPath(ffmpegStatic);

/**
 * Converts any audio format to 16kHz, 16-bit, Mono WAV PCM format required by Azure Speech SDK.
 * @param {string} inputPath - Path to uploaded audio file.
 * @param {string} outputPath - Path to write the WAV file.
 * @returns {Promise<string>} - Path to the converted WAV file.
 */
const convertToWav = (inputPath, outputPath) => {
  return new Promise((resolve, reject) => {
    ffmpeg(inputPath)
      .toFormat('wav')
      .audioChannels(1)
      .audioFrequency(16000)
      .audioCodec('pcm_s16le')
      .on('end', () => {
        resolve(outputPath);
      })
      .on('error', (err) => {
        console.error('ffmpeg conversion error:', err);
        reject(new Error(`Audio conversion failed: ${err.message}`));
      })
      .save(outputPath);
  });
};

/**
 * Controller to handle audio assessment request.
 */
const analyzeAudio = async (req, res) => {
  const uploadedFilePath = req.file.path;
  const tempWavFileName = `converted-${Date.now()}.wav`;
  const tempWavFilePath = path.join(path.dirname(uploadedFilePath), tempWavFileName);

  let convertedFilePath = null;

  try {
    // 1. Convert input audio to PCM Wav (16kHz, Mono)
    console.log(`Converting file ${req.file.originalname} to Azure WAV format...`);
    convertedFilePath = await convertToWav(uploadedFilePath, tempWavFilePath);

    // 2. Perform Pronunciation Assessment on Azure
    console.log('Sending WAV to Azure Speech SDK for pronunciation assessment...');
    const azureResult = await azureSpeechService.assessPronunciation(convertedFilePath);

    // 3. Generate learner-friendly feedback using Gemini 2.5 Flash
    console.log('Sending transcription and metrics to Gemini 2.5 Flash...');
    
    let geminiFeedback;
    try {
      geminiFeedback = await geminiService.getFeedback(
        azureResult.transcript,
        {
          pronunciationScore: azureResult.pronunciationScore,
          accuracy: azureResult.accuracy,
          fluency: azureResult.fluency,
          completeness: azureResult.completeness,
          prosody: azureResult.prosody
        },
        azureResult.mistakes
      );
    } catch (geminiErr) {
      console.warn('Gemini feedback generation failed, falling back to empty suggestions:', geminiErr);
      geminiFeedback = {
        overallFeedback: 'Your audio has been assessed successfully. Work on practicing words with lower accuracy scores.',
        mistakes: azureResult.mistakes.map(m => ({
          word: m.word,
          error: m.errorType,
          suggestion: 'Practice breaking down the syllables of this word.'
        })),
        tips: [
          'Listen to native English speakers and practice mimicking their rhythm.',
          'Focus on words flagged as mispronounced in the transcript view.',
          'Record yourself regularly to track your progress.'
        ]
      };
    }

    // 4. Return combined analysis response
    return res.status(200).json({
      transcript: azureResult.transcript,
      pronunciationScore: azureResult.pronunciationScore,
      accuracy: azureResult.accuracy,
      fluency: azureResult.fluency,
      completeness: azureResult.completeness,
      prosody: azureResult.prosody,
      words: azureResult.words,
      mistakes: geminiFeedback.mistakes,
      feedback: geminiFeedback.overallFeedback,
      suggestions: geminiFeedback.tips
    });

  } catch (err) {
    console.error('Audio analysis route error:', err);
    return res.status(500).json({
      error: {
        message: err.message || 'An error occurred during audio processing and assessment.'
      }
    });
  } finally {
    // 5. Clean up all temporary files immediately (DPDP compliance)
    console.log('Purging temporary audio upload files...');
    await deleteAudio(uploadedFilePath);
    if (convertedFilePath) {
      await deleteAudio(convertedFilePath);
    }
  }
};

module.exports = {
  analyzeAudio
};
