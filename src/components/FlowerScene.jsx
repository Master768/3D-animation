import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { generateStemGeometry } from '../geometry/generateStemGeometry.js';
import { smoothstep } from '../animation/easing.js';
import FlowerHead from './FlowerHead.jsx';
import FlowerReceptacle from './FlowerReceptacle.jsx';
import FlowerStem from './FlowerStem.jsx';
import FlowerLeaf from './FlowerLeaf.jsx';
import FlowerLighting from './FlowerLighting.jsx';
import AnimatedFlower from './AnimatedFlower.jsx';

function ProceduralFlower({ config }) {
  const { stemGeometry, receptacleGeometry, curve } = useMemo(
    () =>
      generateStemGeometry({
        length: config.stem.length,
        thickness: config.stem.thickness,
        curvature: config.stem.curvature,
        radialSegments: config.stem.radialSegments,
        tubularSegments: config.stem.tubularSegments,
        receptacleTopRadius: config.receptacle.topRadius,
        receptacleBottomRadius: config.receptacle.bottomRadius,
        receptacleHeight: config.receptacle.height,
        headPosition: config.flowerHead.position,
        headRotation: config.flowerHead.rotation,
      }),
    [config]
  );

  const leafAttachments = useMemo(
    () =>
      config.leaves.attachments.slice(0, config.leaves.count).map((att, idx) => {
        const pt = curve.getPointAt(att.stemT);
        return {
          ...att,
          key: `leaf-${idx}`,
          position: [pt.x, pt.y, pt.z],
          seed: config.seed + 500 + idx * 31,
        };
      }),
    [config, curve]
  );

  return (
    <group name="procedural-flower-reference">
      <FlowerHead config={config} />

      <FlowerReceptacle
        geometry={receptacleGeometry}
        position={config.flowerHead.position}
        rotation={config.flowerHead.rotation}
        color={config.receptacle.color}
      />

      <FlowerStem geometry={stemGeometry} color={config.stem.color} />

      {leafAttachments.map((leaf) => (
        <FlowerLeaf
          key={leaf.key}
          position={leaf.position}
          yaw={leaf.yaw}
          pitch={leaf.pitch}
          roll={leaf.roll}
          scale={leaf.scale}
          size={config.leaves.size}
          curvature={config.leaves.curvature}
          color={config.leaves.color}
          veinColor={config.leaves.veinColor}
          seed={leaf.seed}
        />
      ))}
    </group>
  );
}

function CameraController({
  controlsRef,
  activeView,
  presets,
  bloomProgressRef,
  isPlaying,
  manualOverrideRef,
}) {
  const { camera } = useThree();

  useEffect(() => {
    const preset = presets[activeView];
    if (!preset) return;
    camera.position.set(...preset.position);
    if (controlsRef.current) {
      controlsRef.current.target.set(...preset.target);
      controlsRef.current.update();
    }
  }, [activeView, presets, camera, controlsRef]);

  useFrame((state) => {
    if (!isPlaying || manualOverrideRef.current) return;
    const p = bloomProgressRef.current;
    const aspect = state.size.width / Math.max(1, state.size.height);
    // Pull back slightly on portrait mobile screens so wide outer petals never clip horizontally
    const mobileZoomOut = aspect < 1 ? Math.min(1.55, 0.92 / Math.sqrt(aspect)) : 1.0;

    // Continuous 3D orbital angle + zoom deep into core (p ~ 0.65) -> pull back to full bloom (p = 1.0)
    const orbitAngle = p * 2.1;
    let radius;
    let camY;
    let tgtY;

    if (p < 0.38) {
      const t = smoothstep(0, 0.38, p);
      radius = (7.4 - t * 0.6) * mobileZoomOut;
      camY = 2.1 + t * 1.3;
      tgtY = -0.3 + t * 0.2;
    } else if (p < 0.68) {
      const t = smoothstep(0.38, 0.68, p);
      radius = (6.8 - t * 4.55) * (aspect < 1 ? 1.15 : 1.0); // Zoom deep into core
      camY = 3.4 - t * 0.95;
      tgtY = -0.1 + t * 1.55;
    } else {
      const t = smoothstep(0.68, 1.0, p);
      radius = (2.25 + t * 5.0) * mobileZoomOut; // Pull back out
      camY = 2.45 + t * 0.6;
      tgtY = 1.45 - t * 1.7;
    }

    camera.position.set(
      Math.sin(orbitAngle) * radius,
      camY,
      Math.cos(orbitAngle) * radius
    );
    if (controlsRef.current) {
      controlsRef.current.target.set(0, tgtY, 0);
      controlsRef.current.update();
    }
  });

  return null;
}

export default function FlowerScene({
  config,
  typographyConfig,
  bloomConfig,
  renderMode = 'typography',
  bloomProgressRef,
  isPlaying,
  speed,
  activeView = 'flower',
  manualOverrideRef,
  onProgressTick,
  onStatsReady,
}) {
  const controlsRef = useRef(null);
  const showSolid = renderMode === 'geometry' || renderMode === 'comparison';

  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;

  return (
    <Canvas
      dpr={isMobile ? [1, 1.5] : [1, 2]}
      gl={{
        antialias: !isMobile,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.08,
        outputColorSpace: THREE.SRGBColorSpace,
      }}
      camera={{
        position: config.camera.position,
        fov: config.camera.fov,
        near: 0.05,
        far: 100,
      }}
      style={{ width: '100%', height: '100%', background: '#000000', touchAction: 'none' }}
    >
      <color attach="background" args={['#000000']} />

      {/* No external lights in pure typography mode; only for solid geometry comparison */}
      {showSolid && <FlowerLighting lighting={config.lighting} />}

      {showSolid && <ProceduralFlower config={config} />}

      <AnimatedFlower
        flowerConfig={config}
        bloomConfig={bloomConfig}
        renderMode={renderMode}
        bloomProgressRef={bloomProgressRef}
        isPlaying={isPlaying}
        speed={speed}
        onProgressTick={onProgressTick}
        onStatsReady={onStatsReady}
      />

      <CameraController
        controlsRef={controlsRef}
        activeView={activeView}
        presets={typographyConfig.cameraPresets}
        bloomProgressRef={bloomProgressRef}
        isPlaying={isPlaying}
        manualOverrideRef={manualOverrideRef}
      />

      <OrbitControls
        ref={controlsRef}
        target={config.camera.target}
        enableDamping
        dampingFactor={0.06}
        enablePan={false}
        minDistance={0.65}
        maxDistance={14}
        onStart={() => {
          if (manualOverrideRef) manualOverrideRef.current = true;
        }}
      />
    </Canvas>
  );
}
