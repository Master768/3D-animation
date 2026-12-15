/**
 * Central deterministic configuration for the lush, rounded peony/carnation-like bloom.
 * 57 overlapping irregular petals across outer (15), middle (24), and inner (18) layers.
 */
export const flowerConfig = {
  seed: 20261215,

  flowerHead: {
    width: 4.5,
    height: 2.05,
    depth: 2.5,
    scale: 1.18,
    position: [0, 1.35, 0],
    rotation: [0.36, 0.16, 0],
  },

  petals: {
    resolution: {
      uSegments: 36,
      vSegments: 22,
    },
    overlap: 0.35,
    colourVariation: 0.12,
    layers: {
      outer: {
        id: 'outer',
        count: 7,
        length: 2.65,
        width: 2.55,
        curvature: 0.3,
        cupDepth: 0.56,
        thickness: 0.026,
        baseRadius: 0.52,
        tiltAngle: 1.78, // 95-110 deg: drooping slightly downward, framing underside
        tipCurl: 0.36,
        deformation: 0.03,
        colors: ['#6E1D34', '#9E2F50', '#C94A6E'],
      },
      upperOuter: {
        id: 'upperOuter',
        count: 9,
        length: 2.35,
        width: 2.2,
        curvature: 0.22,
        cupDepth: 0.58,
        thickness: 0.025,
        baseRadius: 0.44,
        tiltAngle: 1.35, // 70-85 deg: opening wide horizontally
        tipCurl: 0.28,
        deformation: 0.028,
        colors: ['#9E2F50', '#C94A6E', '#E07294'],
      },
      middle: {
        id: 'middle',
        count: 9,
        length: 1.98,
        width: 1.8,
        curvature: 0.12,
        cupDepth: 0.62,
        thickness: 0.024,
        baseRadius: 0.35,
        tiltAngle: 0.92, // 45-60 deg: arching upward and outward, deeply cupped
        tipCurl: 0.18,
        deformation: 0.024,
        colors: ['#C94A6E', '#E07294', '#9E2F50'],
      },
      upperInner: {
        id: 'upperInner',
        count: 7,
        length: 1.62,
        width: 1.36,
        curvature: -0.1,
        cupDepth: 0.6,
        thickness: 0.022,
        baseRadius: 0.24,
        tiltAngle: 0.56, // 25-40 deg: standing upright, curving inward
        tipCurl: 0.08,
        deformation: 0.02,
        colors: ['#C94A6E', '#E07294', '#F5B5C8'],
      },
      inner: {
        id: 'inner',
        count: 5,
        length: 1.26,
        width: 1.02,
        curvature: -0.28,
        cupDepth: 0.56,
        thickness: 0.02,
        baseRadius: 0.14,
        tiltAngle: 0.18, // 5-15 deg: tightly curled inward to form central swirl
        tipCurl: 0.02,
        deformation: 0.016,
        colors: ['#E07294', '#F5B5C8', '#C94A6E'],
      },
    },
  },

  centre: {
    radius: 0.15,
    color: '#7a0f40',
  },

  receptacle: {
    topRadius: 0.56,
    bottomRadius: 0.068,
    height: 0.52,
    color: '#235932',
    sepalCount: 6,
    sepalColor: '#296339',
  },

  stem: {
    length: 5.2,
    thickness: 0.18,
    curvature: 0.24,
    radialSegments: 16,
    tubularSegments: 48,
    color: '#1e4d2b',
  },

  leaves: {
    count: 3,
    size: 1.48,
    curvature: 0.26,
    color: '#255c35',
    veinColor: '#3f8a54',
    attachments: [
      { stemT: 0.26, yaw: 2.65, pitch: 0.36, roll: 0.16, scale: 1.05 },
      { stemT: 0.46, yaw: -0.32, pitch: 0.34, roll: -0.18, scale: 0.96 },
      { stemT: 0.66, yaw: 2.1, pitch: 0.42, roll: 0.12, scale: 0.84 },
    ],
  },

  camera: {
    position: [0.3, 3.05, 7.15],
    target: [0, -0.25, 0],
    fov: 38,
  },

  lighting: {
    keyIntensity: 2.6,
    fillIntensity: 1.25,
    rimIntensity: 1.9,
    stemIntensity: 1.6,
    ambientIntensity: 0.42,
  },
};
