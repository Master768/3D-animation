/**
 * Deterministic LCG PRNG for reproducible surface sampling and language distribution.
 */
export function createSeededRandom(seed = 20261215) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
