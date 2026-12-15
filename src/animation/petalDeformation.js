import * as THREE from 'three';
import { createSeededRng } from '../geometry/generatePetalGeometry.js';

/**
 * Evaluates a point on a deforming petal surface at (u, v) for any bloomProgress in [0, 1].
 * Matches the GPU bloomVertexShader.glsl math exactly.
 */
export function deformPetalSurface(u, v, localProgress, petalCfg) {
  const {
    length,
    width,
    curvatureStart,
    curvatureEnd,
    cupStart,
    cupEnd,
    curlStart,
    curlEnd,
    deformation,
    phase1,
    phase2,
    asym,
    ruffleFreq,
  } = petalCfg;

  const curvature = curvatureStart + (curvatureEnd - curvatureStart) * localProgress;
  const cupDepth = cupStart + (cupEnd - cupStart) * localProgress;
  const tipCurl = curlStart + (curlEnd - curlStart) * localProgress;

  const baseProfile = 0.14 + 0.86 * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.62)), 0.72);
  const edgeWave =
    Math.sin(u * 3.1 + phase1) * deformation * Math.pow(u, 1.1) +
    Math.cos(v * 2.8 + phase2) * deformation * 0.5 * u;

  const halfW = width * 0.5 * baseProfile * (1 + edgeWave + asym * v * u);
  const x = halfW * v;
  const y = length * (u - 0.1 * Math.pow(u, 2.4));

  const archZ = curvature * Math.pow(Math.sin(Math.PI * u * 0.85), 1.3);
  const uCentered = 2 * u - 1;
  const pringlesSaddle =
    cupDepth * (0.45 * (1 - v * v) - 0.38 * (1 - uCentered * uCentered)) * Math.sin(Math.PI * u);
  const outerTipCurl = tipCurl * Math.pow(Math.max(0, u - 0.68) / 0.32, 2.0);
  const laysWave =
    Math.sin(u * Math.PI * 3.5 + phase1) * deformation * 1.15 * Math.sin(Math.PI * u) +
    Math.sin(v * ruffleFreq + phase2) * deformation * 0.9 * Math.pow(u, 1.8);

  const z = archZ + pringlesSaddle + outerTipCurl + laysWave;
  return new THREE.Vector3(x, y, z);
}

/**
 * Generates deterministic per-petal animation descriptors for all 5 layers.
 */
export function buildPetalAnimationDescriptors(flowerConfig, bloomConfig) {
  const rng = createSeededRng(flowerConfig.seed + 303);
  const layerOrder = Object.keys(flowerConfig.petals.layers);
  let cumulativeOffset = 0;

  const descriptors = [];

  layerOrder.forEach((layerKey, layerIndex) => {
    const layerCfg = flowerConfig.petals.layers[layerKey];
    const closed = bloomConfig.closedStates[layerKey];
    const window = bloomConfig.layerWindows[layerKey];
    const angleStep = (Math.PI * 2) / layerCfg.count;

    if (layerIndex > 0) {
      const prevCount = flowerConfig.petals.layers[layerOrder[layerIndex - 1]].count;
      cumulativeOffset += Math.PI / prevCount;
    }

    for (let i = 0; i < layerCfg.count; i++) {
      const azimuth = cumulativeOffset + i * angleStep + (rng() - 0.5) * 0.06;
      const scaleJitter = 0.96 + rng() * 0.08;

      descriptors.push({
        petalId: `${layerKey}-${i}`,
        layerId: layerKey,
        layerIndex,
        petalIndex: i,
        azimuth,
        length: layerCfg.length * scaleJitter,
        width: layerCfg.width * (0.96 + rng() * 0.08),
        thickness: layerCfg.thickness,
        deformation: layerCfg.deformation,
        yOffset: -layerIndex * 0.015 + (rng() - 0.5) * 0.02,
        roll: (rng() - 0.5) * 0.06,

        // Closed -> Open parameters
        tiltStart: closed.tilt + (rng() - 0.5) * 0.03,
        tiltEnd: layerCfg.tiltAngle + (rng() - 0.5) * 0.05,
        radialStart: closed.baseRadius + (rng() - 0.5) * 0.015,
        radialEnd: layerCfg.baseRadius + (rng() - 0.5) * 0.025,
        curvatureStart: closed.curvature,
        curvatureEnd: layerCfg.curvature + (rng() - 0.5) * 0.04,
        cupStart: closed.cupDepth,
        cupEnd: layerCfg.cupDepth * (0.95 + rng() * 0.1),
        curlStart: closed.tipCurl,
        curlEnd: layerCfg.tipCurl,
        twistAmount: (rng() - 0.5) * 0.08,

        // Deterministic per-petal timing variation
        layerWindow: window,
        openingDelay: (rng() - 0.5) * 0.05,
        durationScale: 0.9 + rng() * 0.2,
        seed: flowerConfig.seed + layerIndex * 200 + i * 23,
      });
    }
  });

  return descriptors;
}
