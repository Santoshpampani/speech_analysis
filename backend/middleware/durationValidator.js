const getAudioDuration = require('../utils/duration');
const deleteAudio = require('../utils/deleteAudio');

/**
 * Express middleware to validate that the uploaded audio is between 30 and 45 seconds.
 */
const durationValidator = async (req, res, next) => {
  if (!req.file) {
    return res.status(400).json({ error: { message: 'No audio file uploaded.' } });
  }

  const filePath = req.file.path;

  try {
    const duration = await getAudioDuration(filePath);
    req.audioDuration = duration; 

 
    const minDuration = 29.5;
    const maxDuration = 45.5;

    if (duration < minDuration || duration > maxDuration) {
      // Clean up file immediately
      await deleteAudio(filePath);
      return res.status(400).json({
        error: {
          message: `Audio duration must be between 30 and 45 seconds. Your audio is ${duration.toFixed(1)} seconds.`
        }
      });
    }

    next();
  } catch (err) {
    console.error('Duration validation failed:', err);
    // Clean up file if metadata is unreadable
    await deleteAudio(filePath);
    return res.status(400).json({
      error: { message: `Failed to process audio metadata: ${err.message}` }
    });
  }
};

module.exports = durationValidator;
