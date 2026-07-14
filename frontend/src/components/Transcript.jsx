import React, { useState } from 'react';
import { FaFileAlt, FaVolumeUp } from 'react-icons/fa';

const Transcript = ({ words }) => {
  const [selectedWord, setSelectedWord] = useState(null);

  if (!words || words.length === 0) return null;

  const handleWordClick = (wordObj) => {
    setSelectedWord(wordObj);
  };

  // Helper to class-map error types
  const getWordClass = (errorType) => {
    switch (errorType) {
      case 'Mispronunciation':
        return 'word-mispronunciation';
      case 'Omission':
        return 'word-omission';
      case 'Insertion':
        return 'word-insertion';
      default:
        return 'word-correct';
    }
  };

  // Helper to color phoneme scores
  const getPhonemeScoreColor = (score) => {
    if (score >= 80) return 'var(--color-success)';
    if (score >= 60) return 'var(--color-warning)';
    return 'var(--color-danger)';
  };

  return (
    <div className="glass-card transcript-card" style={{ gridColumn: '1 / -1' }}>
      <h2 className="section-title">
        <FaFileAlt /> Interactive Transcript
      </h2>
      <p className="subtitle">
        Click on any highlighted word below to see its phonetic breakdown and syllable-level score.
      </p>

      {/* Interactive text block */}
      <div className="transcript-text">
        {words.map((w, index) => {
          const isSelected = selectedWord && selectedWord.word === w.word && selectedWord.accuracyScore === w.accuracyScore;
          return (
            <span
              key={`${w.word}-${index}`}
              className={`word-span ${getWordClass(w.errorType)}`}
              onClick={() => handleWordClick(w)}
              style={{
                backgroundColor: isSelected ? 'rgba(var(--primary-rgb), 0.15)' : undefined,
                fontWeight: w.errorType !== 'None' ? '700' : '400'
              }}
            >
              {w.word}
            </span>
          );
        })}
      </div>

      {/* Phoneme breakdown popup */}
      {selectedWord && (
        <div className="phoneme-popup">
          <div className="phoneme-word-title">
            <span>
              Phonetic Breakdown: <strong style={{ color: 'var(--primary-color)' }}>"{selectedWord.word}"</strong>
            </span>
            <span 
              className={`error-badge error-badge-${selectedWord.errorType.toLowerCase()}`}
              style={{ fontSize: '0.75rem', padding: '0.2rem 0.5rem' }}
            >
              {selectedWord.errorType === 'None' ? `Accuracy: ${selectedWord.accuracyScore}%` : selectedWord.errorType}
            </span>
          </div>

          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Overall Word Accuracy: <strong>{selectedWord.accuracyScore}/100</strong>
          </p>

          {selectedWord.phonemes && selectedWord.phonemes.length > 0 ? (
            <div>
              <div className="phonemes-list">
                {selectedWord.phonemes.map((p, pIndex) => (
                  <div className="phoneme-badge" key={`${p.phoneme}-${pIndex}`}>
                    <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                      /{p.phoneme}/
                    </span>
                    <span 
                      className="phoneme-score" 
                      style={{ color: getPhonemeScoreColor(p.accuracyScore) }}
                    >
                      {p.accuracyScore}
                    </span>
                  </div>
                ))}
              </div>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                Phonemes are speech sounds. Scores represent pronunciation accuracy for each individual sound.
              </p>
            </div>
          ) : (
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
              No phoneme level data available for this word.
            </p>
          )}
          
          <button 
            className="btn btn-secondary" 
            style={{ padding: '0.3rem 0.75rem', fontSize: '0.75rem', marginTop: '0.5rem', alignSelf: 'flex-end' }}
            onClick={() => setSelectedWord(null)}
          >
            Close Breakdown
          </button>
        </div>
      )}
    </div>
  );
};

export default Transcript;
