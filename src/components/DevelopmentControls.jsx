import React from 'react';

export default function DevelopmentControls({
  renderMode,
  onChangeRenderMode,
  orientationMode,
  onChangeOrientation,
  onSelectView,
  stats,
}) {
  return (
    <div
      style={{
        position: 'fixed',
        top: 16,
        left: 16,
        zIndex: 20,
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        padding: '10px 12px',
        background: 'rgba(10, 10, 14, 0.72)',
        border: '1px solid rgba(255, 255, 255, 0.12)',
        borderRadius: 8,
        color: '#e5e7eb',
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
        fontSize: 11,
        backdropFilter: 'blur(6px)',
      }}
    >
      <div style={{ color: '#f9a8d4', fontWeight: 600 }}>
        Language of Love — Typography Sculpture
      </div>
      <div style={{ color: '#9ca3af' }}>
        {stats.instanceCount.toLocaleString()} packed phrases • {stats.languageCount} languages
      </div>

      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={() => onSelectView('flower')}
          style={btnStyle}
        >
          Flower View
        </button>
        <button
          type="button"
          onClick={() => onSelectView('detail')}
          style={btnStyle}
        >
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
                  ? 'rgba(244, 114, 182, 0.75)'
                  : 'rgba(255, 255, 255, 0.16)',
            }}
          >
            {mode}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
        <span style={{ color: '#9ca3af' }}>Align:</span>
        {['surface', 'camera'].map((mode) => (
          <button
            key={mode}
            type="button"
            onClick={() => onChangeOrientation(mode)}
            style={{
              ...btnStyle,
              borderColor:
                orientationMode === mode
                  ? 'rgba(244, 114, 182, 0.75)'
                  : 'rgba(255, 255, 255, 0.16)',
            }}
          >
            {mode}
          </button>
        ))}
      </div>
    </div>
  );
}

const btnStyle = {
  background: 'rgba(255, 255, 255, 0.06)',
  border: '1px solid rgba(255, 255, 255, 0.16)',
  color: '#f3f4f6',
  borderRadius: 5,
  padding: '4px 8px',
  fontSize: 10,
  fontFamily: 'inherit',
  cursor: 'pointer',
};
