const multer = require('multer');
const path = require('path');
const fs = require('fs-extra');

// Storage configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, '../uploads');
    fs.ensureDirSync(dir);
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    // Preserving the original extension, fallback to .wav if empty
    let ext = path.extname(file.originalname).toLowerCase();
    if (!ext) {
      if (file.mimetype === 'audio/mpeg' || file.mimetype === 'audio/mp3') ext = '.mp3';
      else if (file.mimetype === 'audio/x-m4a' || file.mimetype === 'audio/m4a' || file.mimetype === 'audio/mp4') ext = '.m4a';
      else if (file.mimetype === 'audio/webm' || file.mimetype === 'video/webm') ext = '.webm';
      else if (file.mimetype === 'audio/ogg') ext = '.ogg';
      else ext = '.wav';
    }
    cb(null, `upload-${uniqueSuffix}${ext}`);
  }
});

// File filter for audio files
const fileFilter = (req, file, cb) => {
  const allowedMimeTypes = [
    'audio/wav',
    'audio/x-wav',
    'audio/wave',
    'audio/mpeg',
    'audio/mp3',
    'audio/m4a',
    'audio/x-m4a',
    'audio/mp4',
    'audio/webm',
    'audio/ogg',
    'audio/x-aac',
    'audio/aac',
    'video/webm', // MediaRecorder often labels WebM audio as video/webm
    'application/octet-stream' // fallback for raw blob uploads
  ];
  
  const allowedExtensions = ['.wav', '.mp3', '.m4a', '.webm', '.ogg', '.aac', '.mp4'];
  const ext = path.extname(file.originalname).toLowerCase();
  
  if (allowedMimeTypes.includes(file.mimetype) || allowedExtensions.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error(`Unsupported audio format: ${file.mimetype} (${ext}). Supported formats are WAV, MP3, M4A, WEBM, and OGG.`), false);
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10 MB limit
  }
});

// Wrapper to handle Multer errors and return clean JSON responses
const uploadSingle = (fieldName) => {
  const multerUpload = upload.single(fieldName);
  
  return (req, res, next) => {
    multerUpload(req, res, (err) => {
      if (err) {
        if (err instanceof multer.MulterError) {
          if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({
              error: { message: 'File is too large. Maximum size allowed is 10MB.' }
            });
          }
          return res.status(400).json({
            error: { message: `File upload error: ${err.message}` }
          });
        }
        return res.status(400).json({
          error: { message: err.message }
        });
      }
      
      if (!req.file) {
        return res.status(400).json({
          error: { message: 'No audio file uploaded. Please upload a valid audio file.' }
        });
      }
      
      next();
    });
  };
};

module.exports = {
  single: uploadSingle
};
