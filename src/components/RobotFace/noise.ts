// ═══════════════════════════════════════════════════════════════════════════════
// ORGANIC MOTION NOISE
// Uses simplex noise to generate never-repeating, organic movement.
// This is what makes the face feel ALIVE — never perfectly still.
// ═══════════════════════════════════════════════════════════════════════════════

import { createNoise2D } from "simplex-noise";

// Create separate noise generators for independent channels
const noiseX = createNoise2D();
const noiseY = createNoise2D();
const noiseTilt = createNoise2D();
const noiseScale = createNoise2D();
const noiseBrow = createNoise2D();
const noisePupil = createNoise2D();

export interface MotionNoise {
  headX: number;
  headY: number;
  headTilt: number;
  headScale: number;
  browL: number;
  browR: number;
  pupilX: number;
  pupilY: number;
  glowPulse: number;
}

/**
 * Sample all noise channels at a given time.
 * Tuned for kawaii mascot — gentle, soft wobble. Never dramatic.
 * @param t - time in seconds
 * @param energy - 0..1 amplitude multiplier
 */
export function sampleNoise(t: number, energy: number): MotionNoise {
  const e = energy * 0.6 + 0.2; // always a tiny bit alive

  return {
    headX:     noiseX(t * 0.25, 0) * 1.5 * e,
    headY:     noiseY(t * 0.2, 1) * 1.2 * e,
    headTilt:  noiseTilt(t * 0.18, 2) * 0.8 * e,
    headScale: 1 + noiseScale(t * 0.12, 3) * 0.005 * e,
    browL:     noiseBrow(t * 0.3, 4) * 0.8 * e,
    browR:     noiseBrow(t * 0.3, 5) * 0.8 * e,
    pupilX:    noisePupil(t * 0.35, 6) * 1.5 * e,
    pupilY:    noisePupil(t * 0.3, 7) * 1.0 * e,
    glowPulse: 1 + noiseScale(t * 0.4, 8) * 0.04 * e,
  };
}
