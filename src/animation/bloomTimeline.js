import { clamp01, easeInOutCubic, easeOutSine } from './easing.js';

/**
 * Computes eased local bloom progress in [0, 1] for an individual petal
 * given global bloomProgress in [0, 1] and the layer's timing window.
 */
export function computePetalProgress(globalProgress, layerWindow, petalDelayOffset = 0, durationScale = 1) {
  const start = clamp01(layerWindow.start + petalDelayOffset);
  const span = Math.max(0.08, (layerWindow.end - layerWindow.start) * durationScale);
  const raw = clamp01((globalProgress - start) / span);

  // Blend easeInOutCubic for smooth unfolding with easeOutSine for gentle settling
  return 0.75 * easeInOutCubic(raw) + 0.25 * easeOutSine(raw);
}
