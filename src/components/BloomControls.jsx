import React from 'react';

export default function BloomControls({
  bloomProgress,
  isPlaying,
  speed,
  renderMode,
  onTogglePlay,
  onReplay,
  onReset,
  onChangeSpeed,
  onScrubProgress,
  onChangeRenderMode,
  onSelectView,
}) {
  return (
    <>
      <div
        style={{
          position: 'fixed',
          top: 16,
          left: 16,
          zIndex: 20,
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
          padding: '12px 14px',
          background: 'rgba(10, 10, 14, 0.78)',
          border: '1px solid rgba(255, 255, 255, 0.14)',
          borderRadius: 10,
          color: '#e5e7eb',
          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
          fontSize: 11,
          backdropFilter: 'blur(8px)',
          width: 270,
        }}
      >
        <div style={{ color: '#f9a8d4', fontWeight: 600 }}>
          Language of Love — Stage 3 Bloom
        </div>
        <div style={{ color: '#9ca3af', fontSize: 10 }}>
          22,186 expressions • 117 languages
        </div>

        {/* Playback Controls */}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button type="button" onClick={onTogglePlay} style={btnStyle}>
            {isPlaying ? 'Pause' : bloomProgress >= 1 ? 'Resume' : 'Play'}
          </button>
          <button type="button" onClick={onReplay} style={btnStyle}>
            Replay
          </button>
          <button type="button" onClick={onReset} style={btnStyle}>
            Reset Bud
          </button>
        </div>

        {/* Manual Bloom Progress Slider */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: '#d1d5db' }}>
            <span>Bloom Progress</span>
            <span>{Math.round(bloomProgress * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.002}
            value={bloomProgress}
            onChange={(e) => onScrubProgress(parseFloat(e.target.value))}
            style={{ width: '100%', accentColor: '#ec4899', cursor: 'pointer' }}
          />
        </div>

        {/* Speed Selector */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ color: '#9ca3af' }}>Speed:</span>
          {[0.5, 1, 2].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => onChangeSpeed(s)}
              style={{
                ...btnStyle,
                borderColor:
                  speed === s ? 'rgba(244, 114, 182, 0.8)' : 'rgba(255, 255, 255, 0.16)',
              }}
            >
              {s}x
            </button>
          ))}
        </div>

        {/* Camera & Render Mode */}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button type="button" onClick={() => onSelectView('flower')} style={btnStyle}>
            Flower View
          </button>
          <button type="button" onClick={() => onSelectView('detail')} style={btnStyle}>
            Detail View
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <span style={{ color: '#9ca3af' }}>Mode:</span>
          {['typography', 'geometry', 'comparison'].map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => onChangeRenderMode(mode)}
              style={{
                ...btnStyle,
                borderColor:
                  renderMode === mode
                    ? 'rgba(244, 114, 182, 0.8)'
                    : 'rgba(255, 255, 255, 0.16)',
              }}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {/* Final Poetic Message fading in at full bloom */}
      <div
        style={{
          position: 'fixed',
          bottom: 26,
          left: '50%',
          transform: 'translateX(-50%)',
          textAlign: 'center',
          pointerEvents: 'none',
          zIndex: 15,
          opacity: bloomProgress >= 0.9 ? Math.min(1, (bloomProgress - 0.9) / 0.1) : 0,
          transition: 'opacity 0.8s ease',
          fontFamily: 'Georgia, serif',
          fontStyle: 'italic',
          fontSize: 'clamp(16px, 2vw, 22px)',
          color: 'rgba(249, 250, 251, 0.9)',
          textShadow: '0 2px 16px rgba(0, 0, 0, 0.9)',
        }}
      >
        Love is spoken in 117 languages, but felt in one.
      </div>
    </>
  );
}

const btnStyle = {
  background: 'rgba(255, 255, 255, 0.07)',
  border: '1px solid rgba(255, 255, 255, 0.16)',
  color: '#f3f4f6',
  borderRadius: 5,
  padding: '4px 8px',
  fontSize: 10,
  fontFamily: 'inherit',
  cursor: 'pointer',
};
