import React, { useState, useEffect } from 'react';
import { FaGraduationCap, FaSun, FaMoon, FaUndo, FaBrain, FaInfoCircle, FaPalette, FaArrowLeft } from 'react-icons/fa';
import UploadBox from './components/UploadBox';
import ScoreCard from './components/ScoreCard';
import Transcript from './components/Transcript';
import MistakeTable from './components/MistakeTable';
import FeedbackCard from './components/FeedbackCard';
import Loading from './components/Loading';
import { analyzeAudio } from './services/api';

const safeGetItem = (key, fallback) => {
  try {
    const val = localStorage.getItem(key);
    return val !== null ? val : fallback;
  } catch (e) {
    return fallback;
  }
};

const safeSetItem = (key, value) => {
  try {
    localStorage.setItem(key, value);
  } catch (e) {
    // Ignore storage blocker errors
  }
};

const themesList = [
  { id: 'emerald', name: 'Emerald', gradient: 'linear-gradient(135deg, #10b981, #06b6d4)' },
  { id: 'ocean', name: 'Ocean', gradient: 'linear-gradient(135deg, #0ea5e9, #6366f1)' },
  { id: 'amethyst', name: 'Amethyst', gradient: 'linear-gradient(135deg, #8b5cf6, #d946ef)' },
  { id: 'sunset', name: 'Sunset', gradient: 'linear-gradient(135deg, #f97316, #f43f5e)' },
  { id: 'coral', name: 'Coral', gradient: 'linear-gradient(135deg, #f43f5e, #ea580c)' },
  { id: 'sunlight', name: 'Sunlight', gradient: 'linear-gradient(135deg, #ffe066, #f59e0b)' },
  { id: 'amber', name: 'Amber', gradient: 'linear-gradient(135deg, #fbbf24, #d97706)' }
];

const App = () => {
  // Theme & Mode States (loaded from localStorage or defaults)
  const [theme, setTheme] = useState(() => safeGetItem('aura-theme', 'emerald'));
  const [mode, setMode] = useState(() => safeGetItem('aura-mode', 'dark'));
  const [showPalette, setShowPalette] = useState(false);

  // Application flow states
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [results, setResults] = useState(null);
  const [error, setError] = useState('');

  // Sync theme changes to the HTML document element attributes
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    safeSetItem('aura-theme', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-mode', mode);
    safeSetItem('aura-mode', mode);
  }, [mode]);

  const toggleMode = () => {
    setMode(prev => (prev === 'light' ? 'dark' : 'light'));
  };

  const handleThemeChange = (e) => {
    setTheme(e.target.value);
  };

  // Perform backend analysis call
  const handleAnalyzeAudio = async (audioBlob) => {
    setIsAnalyzing(true);
    setError('');
    setResults(null);

    try {
      const data = await analyzeAudio(audioBlob, 'recorded-speech.wav');
      setResults(data);
    } catch (err) {
      console.error('Analysis error:', err);
      setError(err.message || 'An error occurred during speech analysis. Please verify your connection.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const resetAnalyzer = () => {
    setResults(null);
    setError('');
  };

  return (
    <div className="app-container">
      {/* Ambient Background Glow Blobs */}
      <div className="bg-glow-container">
        <div className="bg-glow-blob bg-glow-1"></div>
        <div className="bg-glow-blob bg-glow-2"></div>
        <div className="bg-glow-blob bg-glow-3"></div>
      </div>

      {/* Navigation Header */}
      <header className="navbar">
        <div className="brand">
          <FaBrain className="brand-icon" />
          <div className="brand-wrapper">
            <span className="brand-notice">Brought to you by</span>
            <span className="brand-text">AuraPronounce AI</span>
          </div>
        </div>

        <span className="nav-tagline">AI English Pronunciation Assessor</span>
        
        <div className="nav-actions">
          {/* Dynamic Color Swatch Selector Popover */}
          <div className="palette-popover-container">
            <button 
              className="palette-toggle-btn"
              onClick={() => setShowPalette(!showPalette)}
              title="Choose Accent Theme"
            >
              <FaPalette style={{ color: 'var(--primary-color)' }} /> Theme
            </button>
            
            {showPalette && (
              <div className="palette-popover">
                <div className="palette-title">Choose Theme</div>
                <div className="palette-grid">
                  {themesList.map((t) => (
                    <button
                      key={t.id}
                      className={`color-swatch-btn ${theme === t.id ? 'active' : ''}`}
                      style={{ background: t.gradient }}
                      onClick={() => {
                        setTheme(t.id);
                        setShowPalette(false);
                      }}
                      title={t.name}
                      aria-label={t.name}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Separate Light/Dark mode toggle button */}
          <button 
            onClick={toggleMode} 
            className="mode-toggle"
            title={mode === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
            aria-label="Toggle dark mode"
          >
            {mode === 'light' ? <FaMoon /> : <FaSun />}
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="main-content">
        {/* Error notification banner */}
        {error && (
          <div className="alert-box alert-box-error glass-card">
            <FaInfoCircle className="alert-box-icon" />
            <div className="alert-box-content">
              <strong style={{ display: 'block', marginBottom: '0.25rem' }}>Analysis Failed</strong>
              {error}
            </div>
          </div>
        )}

        {/* Loading display */}
        {isAnalyzing && <Loading isAnalyzing={isAnalyzing} />}

        {/* Hero Headline + Upload Control Area */}
        {!isAnalyzing && !results && (
          <>
            <div className="hero-section">
              <h1 className="hero-title">
                Free <span className="hero-gradient-text">AI English Pronunciation</span> Assessor
              </h1>
              <p className="hero-subtitle">
                Instantly evaluate your speaking skills, accent, and fluency using cutting-edge cloud acoustics and language models. Get detailed phoneme checks, visual error breakdowns, and custom practice recommendations.
              </p>
            </div>
            <UploadBox onFileSelected={handleAnalyzeAudio} isAnalyzing={isAnalyzing} />
          </>
        )}

        {/* Results Dashboard view */}
        {!isAnalyzing && results && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
            <button 
              className="btn btn-secondary" 
              onClick={resetAnalyzer}
              style={{ 
                alignSelf: 'flex-start', 
                borderRadius: 'var(--radius-full)',
                padding: '0.6rem 1.4rem',
                fontSize: '0.9rem',
                border: '1px solid var(--border-color)',
                backgroundColor: 'var(--bg-input)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}
            >
              <FaArrowLeft style={{ color: 'var(--primary-color)' }} /> Back to Upload
            </button>
            
            {/* Upper grid containing score rings & interactive transcript */}
            <div className="results-grid">
              <ScoreCard 
                scores={{
                  pronunciationScore: results.pronunciationScore,
                  accuracy: results.accuracy,
                  fluency: results.fluency,
                  completeness: results.completeness,
                  prosody: results.prosody
                }} 
              />
              <Transcript words={results.words} />
            </div>

            {/* AI Teacher Feedback panel */}
            <FeedbackCard 
              feedback={results.feedback} 
              suggestions={results.suggestions} 
            />

            {/* Error mistakes correction table */}
            <MistakeTable mistakes={results.mistakes} />

            {/* Action Row - Restart analysis */}
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: '1rem' }}>
              <button className="btn btn-primary" onClick={resetAnalyzer} style={{ padding: '1rem 2.5rem', fontSize: '1.05rem' }}>
                <FaUndo /> Analyze Another Recording
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Footer disclosing DPDP compliance data notes */}
      <footer className="footer">
        <div className="footer-content">
          <p>© 2026 AuraPronounce AI. All rights reserved.</p>
          <p style={{ fontSize: '0.75rem', opacity: 0.8 }}>
            <strong>Data Governance Notice:</strong> In compliance with the Digital Personal Data Protection Act (DPDPA), 
            we collect only your voice upload file for immediate, anonymous, script-free pronunciation grading. 
            All recordings are temporarily written to memory, processed in real-time, and deleted permanently immediately after analysis. 
            No logins, audio copies, or user identity logs are maintained.
          </p>
          <p style={{ fontSize: '0.75rem', opacity: 0.6 }}>
            Processing occurs on Microsoft Azure Cognitive Speech (Language Services) and Google Gemini AI infrastructures, 
            which may involve transit outside local residency zones depending on cloud node distributions.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default App;
