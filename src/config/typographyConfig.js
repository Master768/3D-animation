/**
 * Configuration for Stage 2 — Multilingual Text Surface Generation.
 */
export const typographyConfig = {
  seed: 20261215,
  totalTarget: 22000,

  allocation: {
    outer: 8000,
    middle: 6000,
    inner: 4000,
    stem: 1500,
    leaves: 2000,
    receptacle: 500,
  },

  textSizes: {
    outer: { min: 0.062, max: 0.088 },
    middle: { min: 0.056, max: 0.078 },
    inner: { min: 0.048, max: 0.068 },
    stem: { min: 0.036, max: 0.052 },
    leaves: { min: 0.046, max: 0.068 },
    receptacle: { min: 0.036, max: 0.052 },
  },

  surfaceOffset: {
    petal: 0.002,
    stem: 0.002,
    leaf: 0.002,
    receptacle: 0.002,
  },

  // 'surface' | 'randomized' | 'camera'
  orientationMode: 'surface',

  // 'typography' (default: ONLY text glyphs) | 'geometry' | 'comparison'
  renderMode: 'typography',

  colors: {
    petalPalette: ['#db4b88', '#f472b6', '#ff7eb3', '#fb7185', '#fda4af'],
    innerPetalPalette: ['#f43f8e', '#ff6ba8', '#ff85c0', '#fda4af', '#fbcfe8'],
    stemPalette: ['#22c55e', '#34d399', '#4ade80', '#6ee7b7'],
    leafPalette: ['#34d399', '#4ade80', '#6ee7b7', '#a7f3d0'],
    receptaclePalette: ['#22c55e', '#34d399', '#4ade80', '#6ee7b7'],
  },

  atlas: {
    size: 4096,
    cols: 9,
    rows: 13, // 9 * 13 = 117 slots
    fontSize: 68,
  },

  cameraPresets: {
    flower: {
      position: [0.3, 2.95, 7.25],
      target: [0, -0.25, 0],
    },
    detail: {
      position: [0.6, 2.35, 2.35],
      target: [0.15, 1.55, 0.45],
    },
  },
};
