/**
 * Full Cinematic Timeline Configuration:
 *   0.00 - 0.38 (0s - 6.8s):   Multilingual texts scatter & converge into closed bud + stem grows from bud
 *   0.38 - 0.96 (6.8s - 17.3s): 5 petal layers slowly unfold into full bloom
 *   0.96 - 1.00 (17.3s - 18s): Final settling & glow
 */
export const bloomConfig = {
  duration: 19.0,
  defaultSpeed: 1.0,
  autoPlay: true,

  // 0.00-0.10: 10,000 words float scattered on screen before streaming inward
  scatterWindow: { start: 0.10, end: 0.44 },
  stemGrowthWindow: { start: 0.14, end: 0.42 },

  // Normalized [start, end] windows within [0, 1] global progress
  layerWindows: {
    outer:      { start: 0.42, end: 0.68 },
    upperOuter: { start: 0.48, end: 0.76 },
    middle:     { start: 0.56, end: 0.84 },
    upperInner: { start: 0.64, end: 0.92 },
    inner:      { start: 0.72, end: 0.98 },
  },

  closedStates: {
    outer:      { tilt: 0.24, curvature: -0.34, cupDepth: 0.62, tipCurl: 0.02, baseRadius: 0.34 },
    upperOuter: { tilt: 0.18, curvature: -0.36, cupDepth: 0.60, tipCurl: 0.00, baseRadius: 0.28 },
    middle:     { tilt: 0.13, curvature: -0.38, cupDepth: 0.58, tipCurl: 0.00, baseRadius: 0.22 },
    upperInner: { tilt: 0.08, curvature: -0.40, cupDepth: 0.56, tipCurl: 0.00, baseRadius: 0.16 },
    inner:      { tilt: 0.03, curvature: -0.42, cupDepth: 0.54, tipCurl: 0.00, baseRadius: 0.10 },
  },
};
