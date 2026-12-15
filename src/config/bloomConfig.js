/**
 * Full Cinematic Timeline Configuration:
 *   0.00 - 0.38 (0s - 6.8s):   Multilingual texts scatter & converge into closed bud + stem grows from bud
 *   0.38 - 0.96 (6.8s - 17.3s): 5 petal layers slowly unfold into full bloom
 *   0.96 - 1.00 (17.3s - 18s): Final settling & glow
 */
export const bloomConfig = {
  duration: 18.0,
  defaultSpeed: 1.0,
  autoPlay: true,

  scatterWindow: { start: 0.0, end: 0.4 },
  stemGrowthWindow: { start: 0.08, end: 0.38 },

  // Normalized [start, end] windows within [0, 1] global progress
  layerWindows: {
    outer:      { start: 0.38, end: 0.66 },
    upperOuter: { start: 0.44, end: 0.74 },
    middle:     { start: 0.52, end: 0.82 },
    upperInner: { start: 0.60, end: 0.90 },
    inner:      { start: 0.68, end: 0.97 },
  },

  closedStates: {
    outer:      { tilt: 0.24, curvature: -0.34, cupDepth: 0.62, tipCurl: 0.02, baseRadius: 0.34 },
    upperOuter: { tilt: 0.18, curvature: -0.36, cupDepth: 0.60, tipCurl: 0.00, baseRadius: 0.28 },
    middle:     { tilt: 0.13, curvature: -0.38, cupDepth: 0.58, tipCurl: 0.00, baseRadius: 0.22 },
    upperInner: { tilt: 0.08, curvature: -0.40, cupDepth: 0.56, tipCurl: 0.00, baseRadius: 0.16 },
    inner:      { tilt: 0.03, curvature: -0.42, cupDepth: 0.54, tipCurl: 0.00, baseRadius: 0.10 },
  },
};
