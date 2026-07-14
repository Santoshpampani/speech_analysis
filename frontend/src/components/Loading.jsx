import React, { useEffect, useState } from 'react';

const Loading = ({ isAnalyzing }) => {
  const [activeStep, setActiveStep] = useState(0);

  const steps = [
    'Uploading audio recording to server...',
    'Converting audio and validating duration constraints...',
    'Performing pronunciation assessment via Azure AI...',
    'Generating expert corrective advice with Gemini...',
    'Rendering assessment dashboard...'
  ];

  // Simulate progress step updates while analyzing
  useEffect(() => {
    if (!isAnalyzing) {
      setActiveStep(0);
      return;
    }

    const intervals = [2500, 3000, 6000, 5000]; // approximate delays for steps
    let current = 0;

    const runNext = () => {
      if (current < steps.length - 1) {
        current++;
        setActiveStep(current);
        timerId = setTimeout(runNext, intervals[current - 1] || 4000);
      }
    };

    let timerId = setTimeout(runNext, intervals[0]);

    return () => {
      clearTimeout(timerId);
    };
  }, [isAnalyzing]);

  return (
    <div className="glass-card loader-overlay">
      <div className="spinner-outer">
        <div className="spinner-inner"></div>
        <div className="spinner-inner"></div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)' }}>
          Analyzing Speech Recording
        </h3>
        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
          Please do not close this window. Analysis usually takes 10-15 seconds.
        </p>
      </div>

      <div className="loading-steps">
        {steps.map((step, index) => {
          let stepClass = 'loading-step-item';
          if (index === activeStep) stepClass += ' active';
          else if (index < activeStep) stepClass += ' completed';

          return (
            <div className={stepClass} key={index}>
              <span className="step-bullet"></span>
              <span>{step}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default Loading;
