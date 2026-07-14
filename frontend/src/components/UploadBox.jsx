import React, { useState, useRef, useEffect } from 'react';
import { FaUpload, FaMicrophone, FaStop, FaTrash, FaFileAudio, FaInfoCircle, FaCheckCircle } from 'react-icons/fa';

const UploadBox = ({ onFileSelected, isAnalyzing }) => {
  const [file, setFile] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [consentGranted, setConsentGranted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const timerIntervalRef = useRef(null);
  const fileInputRef = useRef(null);

  // Clean up timer on unmount
  useEffect(() => {
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, []);

  // Format seconds to MM:SS
  const formatTime = (secs) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  // Handle Drag & Drop events
  const handleDragOver = (e) => {
    e.preventDefault();
    if (!isAnalyzing && !isRecording) setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (isAnalyzing || isRecording) return;

    const droppedFiles = e.dataTransfer.files;
    if (droppedFiles && droppedFiles.length > 0) {
      validateAndSetFile(droppedFiles[0]);
    }
  };

  // Validate file size and extension
  const validateAndSetFile = (selectedFile) => {
    setErrorMsg('');
    
    // Check file size (10 MB limit)
    const maxSize = 10 * 1024 * 1024;
    if (selectedFile.size > maxSize) {
      setErrorMsg('File exceeds 10MB limit. Please upload a smaller audio file.');
      return;
    }

    // Check extension
    const allowedExts = ['.wav', '.mp3', '.m4a', '.webm', '.ogg', '.aac', '.mp4'];
    const fileName = selectedFile.name.toLowerCase();
    const hasValidExt = allowedExts.some(ext => fileName.endsWith(ext));
    
    if (!hasValidExt) {
      setErrorMsg('Unsupported audio format. Supported formats: WAV, MP3, M4A, WEBM, OGG.');
      return;
    }

    setFile(selectedFile);
  };

  const handleFileChange = (e) => {
    const selectedFiles = e.target.files;
    if (selectedFiles && selectedFiles.length > 0) {
      validateAndSetFile(selectedFiles[0]);
    }
  };

  // Start Mic Recording
  const startRecording = async () => {
    setErrorMsg('');
    audioChunksRef.current = [];
    setRecordingTime(0);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      let mimeType = 'audio/webm';
      if (MediaRecorder.isTypeSupported('audio/wav')) {
        mimeType = 'audio/wav';
      } else if (MediaRecorder.isTypeSupported('audio/mp4')) {
        mimeType = 'audio/mp4';
      }

      const mediaRecorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
        const ext = mimeType.split('/')[1] || 'wav';
        const fileFromBlob = new File([audioBlob], `recorded-speech.${ext}`, { type: mimeType });
        
        validateAndSetFile(fileFromBlob);
        
        // Stop all tracks on the stream to release microphone
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start(250);
      setIsRecording(true);
      setFile(null); // Clear previous file

      // Set up timer
      timerIntervalRef.current = setInterval(() => {
        setRecordingTime(prev => {
          if (prev >= 45) {
            stopRecording();
            return prev;
          }
          return prev + 1;
        });
      }, 1000);

    } catch (err) {
      console.error('Error starting audio recording:', err);
      setErrorMsg('Microphone access denied or unsupported. Please check browser permissions.');
    }
  };

  // Stop Mic Recording
  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
    }
  };

  const removeFile = () => {
    setFile(null);
    setErrorMsg('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Trigger submission to parent
  const handleAnalyze = () => {
    if (!file) return;
    if (!consentGranted) {
      setErrorMsg('Please grant consent to temporarily process your audio data.');
      return;
    }
    onFileSelected(file);
  };

  const isDurationWarning = file && !isRecording && (recordingTime < 30 || recordingTime > 45) && recordingTime > 0;

  return (
    <div className="hero-control-wrapper">
      {errorMsg && (
        <div className="alert-box alert-box-error">
          <FaInfoCircle className="alert-box-icon" />
          <div className="alert-box-content">{errorMsg}</div>
        </div>
      )}

      {/* Main Tactiq search-style pill bar */}
      <div 
        className={`tactiq-pill-bar ${isDragging ? 'dragging' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {/* Left side: Interactive text display / file picker toggle */}
        <div 
          className="pill-input-side" 
          onClick={() => !isAnalyzing && !isRecording && fileInputRef.current.click()}
        >
          {file ? (
            <div className="preview-file-info">
              <FaFileAudio className="preview-file-icon" />
              <span className="pill-input-text">{file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)</span>
            </div>
          ) : (
            <>
              <FaUpload className="pill-input-icon" />
              <span className="pill-input-text">
                {isDragging ? 'Drop your audio here...' : 'Choose WAV, MP3, M4A file or drag it here...'}
              </span>
            </>
          )}
        </div>

        {/* Right side: Trigger button */}
        <button 
          className="pill-action-btn"
          disabled={!file || !consentGranted || isAnalyzing || isRecording}
          onClick={handleAnalyze}
        >
          Analyze Speech
        </button>
      </div>

      {/* Hidden file input */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept="audio/*"
        style={{ display: 'none' }}
        disabled={isAnalyzing}
      />

      {/* Auxiliary Microphone Control */}
      {!file && !isRecording && (
        <div className="action-row">
          <button className="btn btn-secondary" style={{ borderRadius: 'var(--radius-full)' }} onClick={startRecording} disabled={isAnalyzing}>
            <FaMicrophone style={{ color: 'var(--primary-color)' }} /> Record from Microphone
          </button>
        </div>
      )}

      {/* Recording active panel */}
      {isRecording && (
        <div className="recording-panel">
          <div className="recording-status">
            <span className="recording-dot"></span>
            <span>RECORDING FROM MICROPHONE</span>
          </div>
          <div className="recording-time">{formatTime(recordingTime)}</div>
          <p className="file-spec">Aim for 30 to 45 seconds.</p>
          
          <div className="progress-bar-container">
            <div 
              className="progress-bar" 
              style={{ width: `${Math.min((recordingTime / 45) * 100, 100)}%` }}
            ></div>
          </div>

          <button className="btn btn-danger" onClick={stopRecording}>
            <FaStop /> Stop & Save
          </button>
        </div>
      )}

      {/* File Action Preview block */}
      {file && !isRecording && (
        <div className="preview-row-box">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', textAlign: 'left' }}>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Selected File</span>
            <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{file.name}</span>
            {recordingTime > 0 && (
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                Duration: <strong>{recordingTime}s</strong>
              </span>
            )}
          </div>
          
          <div className="preview-actions">
            {isDurationWarning && (
              <span style={{ fontSize: '0.8rem', color: 'var(--color-danger)', fontWeight: 600 }}>
                ⚠️ Outside 30-45s limit
              </span>
            )}
            <button className="btn btn-secondary" style={{ padding: '0.5rem 1rem' }} onClick={removeFile} disabled={isAnalyzing}>
              <FaTrash /> Remove
            </button>
          </div>
        </div>
      )}

      {/* Consent check card */}
      <div className="consent-container">
        <input
          type="checkbox"
          id="dpdp-consent"
          className="consent-checkbox"
          checked={consentGranted}
          onChange={(e) => setConsentGranted(e.target.checked)}
          disabled={isAnalyzing}
        />
        <label htmlFor="dpdp-consent" className="consent-text">
          <strong>DPDP Consent:</strong> By checking this box, I consent to the temporary upload and processing of my voice audio by Microsoft Azure and Google Gemini services. My audio file will be deleted automatically and permanently from the server immediately after analysis completes.
        </label>
      </div>

      <div className="sub-tagline">
        Quick and simple. No logins. Deleted instantly.
      </div>
    </div>
  );
};

export default UploadBox;
