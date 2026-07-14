import axios from 'axios';

const getBaseURL = () => {
  
  return import.meta.env.VITE_API_URL || 'https://ai-speech-analysis-66eb.onrender.com/api';
};

/**
 * Sends the audio blob to the backend for analysis.
 * @param {Blob|File} audioBlob - The recorded audio blob or file to upload.
 * @param {string} originalName - Fallback name for the file.
 * @returns {Promise<Object>} - The analysis result object.
 */
export const analyzeAudio = async (audioBlob, originalName = 'recording.wav') => {
  const url = `${getBaseURL()}/analyze`;
  const formData = new FormData();
  
  // Ensure the blob is appended with the correct field name 'audio'
  // and filename so multer can parse it.
  const file = new File([audioBlob], originalName, { type: audioBlob.type });
  formData.append('audio', file);

  
  try {
    const response = await axios.post(url, formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    return response.data;
  } catch (err) {
    if (err.response && err.response.data && err.response.data.error) {
      throw new Error(err.response.data.error.message);
    }
    throw new Error(err.message || 'Network error occurred while connecting to the server.');
  }
};
