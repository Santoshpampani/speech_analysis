const fs = require('fs-extra');

/**
 * Safely deletes a file if it exists.
 * @param {string} filePath - Absolute path to the file.
 * @returns {Promise<boolean>} - True if deleted successfully, false otherwise.
 */
const deleteAudio = async (filePath) => {
  if (!filePath) return false;
  
  try {
    const exists = await fs.pathExists(filePath);
    if (exists) {
      await fs.remove(filePath);
      return true;
    }
  } catch (err) {
    console.error(`Error deleting file at ${filePath}:`, err);
  }
  return false;
};

module.exports = deleteAudio;
