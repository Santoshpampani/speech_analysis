const express = require('express');
const router = express.Router();
const uploadMiddleware = require('../middleware/uploadMiddleware');
const durationValidator = require('../middleware/durationValidator');
const uploadController = require('../controllers/uploadController');

// POST /api/analyze - Accepts multipart/form-data with a single 'audio' file
router.post(
  '/analyze',
  uploadMiddleware.single('audio'),
  durationValidator,
  uploadController.analyzeAudio
);

module.exports = router;
