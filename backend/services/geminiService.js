const { GoogleGenAI } = require('@google/genai');
const buildPrompt = require('../utils/promptBuilder');

/**
 * Sends pronunciation metrics, transcription, and errors to Gemini 2.5 Flash.
 * Uses structured schema JSON response.
 * 
 * @param {string} transcript - Speech-to-text transcript.
 * @param {Object} scores - Pronunciation score metrics.
 * @param {Array} mistakes - List of pronunciation errors.
 * @returns {Promise<Object>} - Parsed JSON object containing feedback, corrections, and tips.
 */
const getFeedback = async (transcript, scores, mistakes) => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('Gemini API key is missing (GEMINI_API_KEY) in environment variables.');
  }

  // Initialize the SDK client
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const prompt = buildPrompt(transcript, scores, mistakes);

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            overallFeedback: { 
              type: 'STRING',
              description: 'Constructive overview summary for the learner (2-3 sentences).'
            },
            mistakes: {
              type: 'ARRAY',
              description: 'Detailed analysis of mispronounced words.',
              items: {
                type: 'OBJECT',
                properties: {
                  word: { type: 'STRING', description: 'The mispronounced word.' },
                  error: { type: 'STRING', description: 'The error type.' },
                  suggestion: { type: 'STRING', description: 'Supportive tip on how to correct the sound.' }
                },
                required: ['word', 'error', 'suggestion']
              }
            },
            tips: {
              type: 'ARRAY',
              description: 'Exactly 3 custom suggestions for overall improvement.',
              items: { type: 'STRING' }
            }
          },
          required: ['overallFeedback', 'mistakes', 'tips']
        }
      }
    });

    const responseText = response.text;
    if (!responseText) {
      throw new Error('Received an empty response from Gemini.');
    }

    const parsedJson = JSON.parse(responseText);
    return parsedJson;

  } catch (err) {
    console.error('Gemini feedback service error:', err);
    throw new Error(`Failed to generate feedback from Gemini: ${err.message}`);
  }
};

module.exports = {
  getFeedback
};
