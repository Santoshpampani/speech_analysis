import React from 'react';
import { FaExclamationTriangle, FaCheckCircle } from 'react-icons/fa';

const MistakeTable = ({ mistakes }) => {
  const hasMistakes = mistakes && mistakes.length > 0;

  // Map backend keys to table presentation
  const getBadgeClass = (errType) => {
    switch (errType) {
      case 'Mispronunciation':
        return 'error-badge-mispronunciation';
      case 'Omission':
        return 'error-badge-omission';
      case 'Insertion':
        return 'error-badge-insertion';
      default:
        return 'error-badge-mispronunciation';
    }
  };

  return (
    <div className="glass-card">
      <h2 className="section-title">
        <FaExclamationTriangle /> Detailed Pronunciation Mistakes
      </h2>
      <p className="subtitle">Specific pronunciation issues and AI corrective suggestions.</p>

      {!hasMistakes ? (
        <div 
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '1rem',
            padding: '2.5rem',
            textAlign: 'center',
            backgroundColor: 'rgba(16, 185, 129, 0.05)',
            border: '1px solid rgba(16, 185, 129, 0.2)',
            borderRadius: 'var(--radius-md)'
          }}
        >
          <FaCheckCircle style={{ color: 'var(--color-success)', fontSize: '3rem' }} />
          <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)' }}>Perfect Pronunciation!</h3>
          <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', maxWidth: '500px' }}>
            No clear word-level mispronunciations were flagged in your audio. Your overall articulation is highly accurate and readable.
          </p>
        </div>
      ) : (
        <div className="premium-table-container">
          <table className="premium-table">
            <thead>
              <tr>
                <th>Word</th>
                <th>Error Type</th>
                <th>Pronunciation Suggestion</th>
              </tr>
            </thead>
            <tbody>
              {mistakes.map((item, index) => (
                <tr key={`${item.word}-${index}`}>
                  <td style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{item.word}</td>
                  <td>
                    <span className={`error-badge ${getBadgeClass(item.error)}`}>
                      {item.error}
                    </span>
                  </td>
                  <td style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: '1.4' }}>
                    {item.suggestion}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default MistakeTable;
