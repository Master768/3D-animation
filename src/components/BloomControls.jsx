import React from 'react';

const TOTAL_SENTENCES = 22186;
const TOTAL_LANGUAGES = 117;

export default function BloomControls({ bloomProgress }) {
  // Tick sentences (0 -> 22,186) and languages (0 -> 117) smoothly during scatter-to-bloom assembly
  const countProgress = Math.min(1, bloomProgress / 0.55);
  const eased = 1 - Math.pow(1 - countProgress, 2.2);
  const currentSentences = Math.round(TOTAL_SENTENCES * eased);

  const langProgress = Math.min(1, bloomProgress / 0.42);
  const langEased = 1 - Math.pow(1 - langProgress, 1.8);
  const currentLanguages = Math.round(TOTAL_LANGUAGES * langEased);

  return (
    <>
      <div
        style={{
          position: 'fixed',
          top: 'max(16px, env(safe-area-inset-top))',
          left: 'max(18px, env(safe-area-inset-left))',
          zIndex: 20,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          pointerEvents: 'none',
          fontFamily: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <span
            style={{
              fontSize: 'clamp(10px, 2.6vw, 11px)',
              color: 'rgba(219, 154, 178, 0.78)',
              letterSpacing: '0.04em',
            }}
          >
            sentences
          </span>
          <div
            style={{
              display: 'flex',
              alignItems: 'baseline',
              gap: 6,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            <span
              style={{
                fontSize: 'clamp(18px, 5vw, 22px)',
                fontWeight: 700,
                color: '#f9fafb',
                letterSpacing: '-0.02em',
                textShadow: '0 0 12px rgba(249, 250, 251, 0.22)',
              }}
            >
              {currentSentences.toLocaleString()}
            </span>
            <span
              style={{
                fontSize: 'clamp(11px, 3vw, 12px)',
                fontWeight: 400,
                color: 'rgba(156, 163, 175, 0.7)',
              }}
            >
              / {TOTAL_SENTENCES.toLocaleString()}
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <span
            style={{
              fontSize: 'clamp(10px, 2.6vw, 11px)',
              color: 'rgba(219, 154, 178, 0.78)',
              letterSpacing: '0.04em',
            }}
          >
            languages
          </span>
          <div
            style={{
              display: 'flex',
              alignItems: 'baseline',
              gap: 6,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            <span
              style={{
                fontSize: 'clamp(18px, 5vw, 22px)',
                fontWeight: 700,
                color: '#f9fafb',
                letterSpacing: '-0.02em',
                textShadow: '0 0 12px rgba(249, 250, 251, 0.22)',
              }}
            >
              {currentLanguages}
            </span>
            <span
              style={{
                fontSize: 'clamp(11px, 3vw, 12px)',
                fontWeight: 400,
                color: 'rgba(156, 163, 175, 0.7)',
              }}
            >
              / {TOTAL_LANGUAGES}
            </span>
          </div>
        </div>
      </div>

      {/* Final Poetic Message fading in at full bloom */}
      <div
        style={{
          position: 'fixed',
          bottom: 'max(22px, env(safe-area-inset-bottom))',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '90vw',
          textAlign: 'center',
          pointerEvents: 'none',
          zIndex: 15,
          opacity: bloomProgress >= 0.9 ? Math.min(1, (bloomProgress - 0.9) / 0.1) : 0,
          transition: 'opacity 0.8s ease',
          fontFamily: 'Georgia, serif',
          fontStyle: 'italic',
          fontSize: 'clamp(15px, 3.8vw, 22px)',
          color: 'rgba(249, 250, 251, 0.9)',
          textShadow: '0 2px 16px rgba(0, 0, 0, 0.9)',
        }}
      >
        Love is spoken in 117 languages, but felt in one.
      </div>
    </>
  );
}
