import { generatePetalGeometry, createSeededRng } from './generatePetalGeometry.js';

/**
 * Generates 5 concentric petal layers (7 -> 9 -> 11 -> 13 -> 15 odd counts)
 * where each inner layer is offset by half of the previous layer's angular step
 * so every inner petal overlays cleanly between two outer petals.
 */
export function generateFlowerGeometry(config) {
  const rng = createSeededRng(config.seed);
  const { uSegments, vSegments } = config.petals.resolution;
  const layerOrder = Object.keys(config.petals.layers);

  let cumulativeOffset = 0;

  return layerOrder.map((layerKey, layerIndex) => {
    const layerCfg = config.petals.layers[layerKey];
    const petals = [];
    const angleStep = (Math.PI * 2) / layerCfg.count;

    // Half-step stagger from the previous outer layer so inner petals sit between two outer petals
    if (layerIndex > 0) {
      const prevCount = config.petals.layers[layerOrder[layerIndex - 1]].count;
      cumulativeOffset += Math.PI / prevCount;
    }

    for (let i = 0; i < layerCfg.count; i++) {
      const petalId = `${layerKey}-${i}`;
      const azimuth = cumulativeOffset + i * angleStep + (rng() - 0.5) * 0.06;

      const scaleJitter = 0.96 + rng() * 0.08;
      const length = layerCfg.length * scaleJitter;
      const width = layerCfg.width * (0.96 + rng() * 0.08);
      const curvature = layerCfg.curvature + (rng() - 0.5) * 0.04;
      const cupDepth = layerCfg.cupDepth * (0.95 + rng() * 0.1);

      const geometry = generatePetalGeometry({
        length,
        width,
        curvature,
        cupDepth,
        thickness: layerCfg.thickness,
        tipCurl: layerCfg.tipCurl,
        deformation: layerCfg.deformation,
        uSegments,
        vSegments,
        seed: config.seed + layerIndex * 200 + i * 23,
        petalId,
        layerId: layerKey,
      });

      const radius = layerCfg.baseRadius + (rng() - 0.5) * 0.025;
      const x = Math.sin(azimuth) * radius;
      const z = Math.cos(azimuth) * radius;
      const y = -layerIndex * 0.015 + (rng() - 0.5) * 0.02;

      const tilt = layerCfg.tiltAngle + (rng() - 0.5) * 0.05;
      const roll = (rng() - 0.5) * 0.06;

      const color = layerCfg.colors[i % layerCfg.colors.length];

      petals.push({
        id: petalId,
        layerId: layerKey,
        geometry,
        position: [x, y, z],
        rotation: [tilt, azimuth, roll],
        color,
      });
    }

    return {
      id: layerKey,
      petals,
    };
  });
}
