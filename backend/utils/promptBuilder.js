/**
 * Compiles Azure Speech analysis details into a prompt optimized for Gemini feedback generation.
 * 
 * @param {string} transcript - The spoken transcript.
 * @param {Object} scores - The aggregated scores object.
 * @param {Array} mistakes - List of identified word-level mistakes.
 * @returns {string} - Compiled prompt string.
 */
const buildPrompt = (transcript, scores, mistakes) => {
  const mistakesListText = mistakes && mistakes.length > 0
    ? mistakes.map(m => `- Word: "${m.word}" | Azure Error Category: "${m.errorType}" (Accuracy Score: ${m.accuracyScore}/100)`).join('\n')
    : 'No clear word-level mispronunciations detected by Azure.';

  return `You are a supportive, expert English Pronunciation Coach.
Analyze the user's speech analysis details below and generate a learner-friendly feedback JSON.

=== SPEECH TRANSCRIPT ===
"${transcript}"

=== AZURE SPEECH SCORES ===
- Overall Pronunciation Score: ${scores.pronunciationScore}/100
- Pronunciation Accuracy (articulation of phonemes): ${scores.accuracy}/100
- Fluency (continuity, flow, and pacing): ${scores.fluency}/100
- Completeness (proportion of words spoken): ${scores.completeness}/100
- Prosody (intonation, rhythm, and stress patterns): ${scores.prosody}/100

=== DETECTED PHONETIC ISSUES ===
${mistakesListText}

Please generate a JSON response following this structure:
1. "overallFeedback": A supportive, personalized, human-friendly summary (2-3 sentences). Acknowledge what they did well (e.g. strong fluency or clear words) and state their main improvement area.
2. "mistakes": An array of corrective insights for each word listed under "DETECTED PHONETIC ISSUES" (cap this at a maximum of 10 words if there are too many). Each object should contain:
   - "word": The word string (matching the casing in the transcript).
   - "error": The error type (e.g., "Mispronunciation", "Omission", "Insertion").
   - "suggestion": Friendly, actionable guidance on how to pronounce it correctly. Include spelling aids or sound comparisons (e.g., "Break it down: 'pho-to-graph'. Note that the stress is on the first syllable. The 'ph' makes an /f/ sound.").
3. "tips": A list of exactly 3 customized, high-value practice recommendations based on their scores. (e.g. if Fluency is below 80, recommend phrasing/grouping words; if Prosody is low, recommend rise-and-fall pitch exercises; if Accuracy is low, suggest minimal pairs practice).

Generate the response in strict JSON format.`;
};

module.exports = buildPrompt;
