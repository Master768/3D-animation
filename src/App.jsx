import React, { useRef, useState } from 'react';
import { flowerConfig } from './config/flowerConfig.js';
import { typographyConfig } from './config/typographyConfig.js';
import { bloomConfig } from './config/bloomConfig.js';
import FlowerScene from './components/FlowerScene.jsx';
import BloomControls from './components/BloomControls.jsx';

export default function App() {
  const bloomProgressRef = useRef(0);
  const manualOverrideRef = useRef(false);
  const [bloomProgress, setBloomProgress] = useState(0);
  const [isPlaying, setIsPlaying] = useState(bloomConfig.autoPlay);
  const [speed, setSpeed] = useState(bloomConfig.defaultSpeed);
  const [renderMode, setRenderMode] = useState(typographyConfig.renderMode);
  const [activeView, setActiveView] = useState('flower');

  const handleTogglePlay = () => {
    if (!isPlaying && bloomProgressRef.current >= 1) {
      bloomProgressRef.current = 0;
      setBloomProgress(0);
      manualOverrideRef.current = false;
    }
    setIsPlaying((p) => !p);
  };

  const handleReplay = () => {
    manualOverrideRef.current = false;
    bloomProgressRef.current = 0;
    setBloomProgress(0);
    setIsPlaying(true);
  };

  const handleReset = () => {
    setIsPlaying(false);
    manualOverrideRef.current = false;
    bloomProgressRef.current = 0;
    setBloomProgress(0);
  };

  const handleScrubProgress = (val) => {
    setIsPlaying(false);
    manualOverrideRef.current = true;
    bloomProgressRef.current = val;
    setBloomProgress(val);
  };

  const handleSelectView = (view) => {
    manualOverrideRef.current = true;
    setActiveView(view);
  };

  return (
    <main
      style={{
        width: '100vw',
        height: '100dvh',
        background: '#000000',
        overflow: 'hidden',
        touchAction: 'none',
      }}
    >
      <BloomControls
        bloomProgress={bloomProgress}
        isPlaying={isPlaying}
        speed={speed}
        renderMode={renderMode}
        onTogglePlay={handleTogglePlay}
        onReplay={handleReplay}
        onReset={handleReset}
        onChangeSpeed={setSpeed}
        onScrubProgress={handleScrubProgress}
        onChangeRenderMode={setRenderMode}
        onSelectView={handleSelectView}
      />

      <FlowerScene
        config={flowerConfig}
        typographyConfig={typographyConfig}
        bloomConfig={bloomConfig}
        renderMode={renderMode}
        bloomProgressRef={bloomProgressRef}
        isPlaying={isPlaying}
        speed={speed}
        activeView={activeView}
        manualOverrideRef={manualOverrideRef}
        onProgressTick={setBloomProgress}
      />
    </main>
  );
}
