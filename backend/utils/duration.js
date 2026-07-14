const ffmpeg = require('fluent-ffmpeg');
const ffprobeStatic = require('ffprobe-static');
const ffmpegStatic = require('ffmpeg-static');

// Bind the static binaries to fluent-ffmpeg
ffmpeg.setFfprobePath(ffprobeStatic.path);
ffmpeg.setFfmpegPath(ffmpegStatic);

/**
 * Reads the duration of an audio file in seconds.
 * @param {string} filePath - Absolute path to the audio file.
 * @returns {Promise<number>} - Duration in seconds.
 */
const getAudioDuration = (filePath) => {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(filePath, (err, metadata) => {
      if (err) {
        return reject(err);
      }
      const duration = metadata.format.duration;
      if (duration === undefined || isNaN(duration)) {
        return reject(new Error('Could not parse duration from audio metadata.'));
      }
      resolve(duration);
    });
  });
};

module.exports = getAudioDuration;
