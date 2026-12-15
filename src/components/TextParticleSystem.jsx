import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import vertexShader from '../shaders/textVertexShader.glsl?raw';
import fragmentShader from '../shaders/textFragmentShader.glsl?raw';
import { generateTextAtlas } from '../typography/generateTextAtlas.js';
import { buildTextInstancedGeometry } from '../typography/textInstanceGenerator.js';

export default function TextParticleSystem({
  flowerConfig,
  typographyConfig,
  languages,
  orientationMode = 'surface',
  onStatsReady,
}) {
  const { gl } = useThree();

  const { texture, entries } = useMemo(() => {
    const atlas = generateTextAtlas(languages, typographyConfig.atlas);
    atlas.texture.anisotropy = Math.min(16, gl.capabilities.getMaxAnisotropy());
    return atlas;
  }, [languages, typographyConfig.atlas, gl]);

  const { geometry, count } = useMemo(
    () =>
      buildTextInstancedGeometry(
        flowerConfig,
        { ...typographyConfig, orientationMode },
        entries
      ),
    [flowerConfig, typographyConfig, orientationMode, entries]
  );

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uAtlas: { value: texture },
          uOrientationMode: { value: orientationMode === 'camera' ? 1 : 0 },
        },
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    [texture]
  );

  useEffect(() => {
    material.uniforms.uOrientationMode.value = orientationMode === 'camera' ? 1 : 0;
  }, [material, orientationMode]);

  useEffect(() => {
    if (onStatsReady) {
      onStatsReady({ instanceCount: count, languageCount: languages.length });
    }
  }, [count, languages.length, onStatsReady]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useEffect(() => {
    return () => {
      material.dispose();
      texture.dispose();
    };
  }, [material, texture]);

  return (
    <mesh
      name="text-particle-system"
      geometry={geometry}
      material={material}
      frustumCulled={false}
    />
  );
}
