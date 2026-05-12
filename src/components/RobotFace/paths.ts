// ═══════════════════════════════════════════════════════════════════════════════
// DASAI MOCHI SHAPE LIBRARY — v4 "CAPSULE MASCOT" Edition
//
// Design rules:
// • Eyes = TALL vertical capsules / rounded rectangles — ▮ NOT ●
// • Mouth = visible rounded mochi blob — clearly readable, not microscopic
// • No eyebrows, no pupils — expression through shape + motion
// • Compact mascot proportions — eyes close together, tight face layout
// • Strong silhouette readability — instant Dasai Mochi recognition
//
// Visual references: Dasai Mochi, Tamagotchi, capsule toy robots, Japanese mascots
// ═══════════════════════════════════════════════════════════════════════════════

import type { RobotEmotion, EmotionPose } from "./types";

// ─── Eye Paths ───────────────────────────────────────────────────────────────
// Tall vertical capsules ~46w × 72h at neutral. Soft rounded ends, straight sides.
// No pupils — solid white glowing shapes. Iconic Dasai Mochi ▮ silhouette.
// M-C-L-C structure: rounded cap top, straight side, rounded cap bottom, close.

const EYE = {
  // Idle: tall capsule ~46w × 72h — signature Dasai Mochi ▮ eye
  idle:      "M -23 -36 C -23 -49 23 -49 23 -36 L 23 36 C 23 49 -23 49 -23 36 Z",
  // Happy: thick ^_^ kawaii arc — chubby joyful crescent bridge
  happy:     "M -28 8 C -28 -18 -13 -24 0 -24 C 13 -24 28 -18 28 8 C 18 4 -18 4 -28 8 Z",
  // Sad: slightly droopier, narrower capsule — puppy-eye energy
  sad:       "M -20 -32 C -20 -44 20 -44 20 -32 L 20 32 C 20 44 -20 44 -20 32 Z",
  // Thinking: squinted smaller capsule (left eye)
  thinkingS: "M -17 -26 C -17 -38 17 -38 17 -26 L 17 26 C 17 38 -17 38 -17 26 Z",
  // Thinking: normal capsule (right eye) — same as idle
  thinkingL: "M -23 -36 C -23 -49 23 -49 23 -36 L 23 36 C 23 49 -23 49 -23 36 Z",
  // Listening: taller alert capsules — attentive, slightly bigger
  listening: "M -24 -39 C -24 -52 24 -52 24 -39 L 24 39 C 24 52 -24 52 -24 39 Z",
  // Speaking: lively capsule — slightly squished, energetic
  speaking:  "M -23 -33 C -23 -46 23 -46 23 -33 L 23 33 C 23 46 -23 46 -23 33 Z",
  // Processing: narrower focused capsule — concentrated
  processing:"M -17 -33 C -17 -45 17 -45 17 -33 L 17 33 C 17 45 -17 45 -17 33 Z",
  // Sleeping L: thick droopy crescent — relaxed left eye, sags a little
  sleepingL: "M -27 7 C -22 -13 22 -16 27 3 C 20 -2 -20 2 -27 7 Z",
  // Sleeping R: slightly different tilt — cute asymmetry
  sleepingR: "M -25 4 C -19 -17 21 -13 27 8 C 20 3 -18 -1 -25 4 Z",
  // Surprised: WIDE tall capsules — maximum cartoon shock
  surprised: "M -30 -40 C -30 -56 30 -56 30 -40 L 30 40 C 30 56 -30 56 -30 40 Z",
};

// Blink: wide flat slit matching capsule width
export const EYE_BLINK = "M -23 -3 C -23 -8 23 -8 23 -3 L 23 3 C 23 8 -23 8 -23 3 Z";

// ─── Mouth Paths ─────────────────────────────────────────────────────────────
// Visible rounded mochi-blob shapes. Clearly readable but secondary to eyes.
// Thicker than v3 — should be instantly recognizable as a mouth.
// Soft capsule/blob structure for smooth Flubber morphing.

const MOUTH = {
  // Idle: soft rounded bean — clearly visible, centered
  idle:       "M -16 -5 C -16 -10 -9 -12 0 -12 C 9 -12 16 -10 16 -5 C 16 3 9 9 0 9 C -9 9 -16 3 -16 -5 Z",
  // Happy: wide squishy grin — Dasai Mochi smile, big and readable
  happy:      "M -24 -5 C -24 -12 -13 -15 0 -15 C 13 -15 24 -12 24 -5 C 24 7 15 17 0 17 C -15 17 -24 7 -24 -5 Z",
  // Sad: small pouty blob — still rounded and cute
  sad:        "M -13 -4 C -13 -9 -7 -10 0 -10 C 7 -10 13 -9 13 -4 C 13 2 7 7 0 7 C -7 7 -13 2 -13 -4 Z",
  // Thinking: offset asymmetric wobble blob
  thinking:   "M -12 -4 C -12 -9 -5 -10 2 -10 C 8 -9 14 -8 14 -4 C 14 3 8 8 1 8 C -6 8 -12 3 -12 -4 Z",
  // Listening: rounded attentive oval — soft, focused
  listening:  "M -14 -5 C -14 -10 -8 -12 0 -12 C 8 -12 14 -10 14 -5 C 14 3 8 8 0 8 C -8 8 -14 3 -14 -5 Z",
  // Speaking: bouncy open blob — dynamic, expressive
  speaking:   "M -18 -6 C -18 -13 -9 -16 0 -16 C 9 -16 18 -13 18 -6 C 18 5 10 13 0 13 C -10 13 -18 5 -18 -6 Z",
  // Processing: small round mochi dot — focused
  processing: "M -9 -5 C -9 -10 9 -10 9 -5 C 9 2 5 7 0 7 C -5 7 -9 2 -9 -5 Z",
  // Sleeping: open gummy mouth — tiny "ahhh", mouth-breather energy
  sleeping:   "M -12 -6 C -12 -12 12 -12 12 -6 C 12 4 7 10 0 10 C -7 10 -12 4 -12 -6 Z",
  // Surprised: round "O" — exaggerated cartoon shock
  surprised:  "M -16 -8 C -16 -17 16 -17 16 -8 C 16 6 10 16 0 16 C -10 16 -16 6 -16 -8 Z",
};

// Speaking oscillation targets — visible open/close
export const MOUTH_SPEAK_OPEN = "M -22 -8 C -22 -18 -10 -22 0 -22 C 10 -22 22 -18 22 -8 C 22 8 13 19 0 19 C -13 19 -22 8 -22 -8 Z";
export const MOUTH_SPEAK_CLOSED = "M -12 -3 C -12 -7 12 -7 12 -3 C 12 2 7 5 0 5 C -7 5 -12 2 -12 -3 Z";

// ─── Blush mark (optional decorative) ────────────────────────────────────────
export const BLUSH_DOT = "M -6 0 C -6 -4 6 -4 6 0 C 6 4 -6 4 -6 0 Z";

// ─── Emotion Poses ───────────────────────────────────────────────────────────
// browL/browR kept as tiny invisible shapes (unused visually but keeps type compat)
const TINY = "M -3 0 C -3 -2 3 -2 3 0 C 3 2 -3 2 -3 0 Z";

export const EMOTION_POSES: Record<RobotEmotion, EmotionPose> = {
  idle: {
    eyeL: EYE.idle,
    eyeR: EYE.idle,
    browL: TINY, browR: TINY,
    mouth: MOUTH.idle,
    lidL: 0, lidR: 0,
    pupilScale: 0,
    browOffsetY: 0,
    headTilt: 0,
    headNod: 0,
    glowIntensity: 0.5,
    breathAmp: 1.2,
  },
  happy: {
    eyeL: EYE.happy,
    eyeR: EYE.happy,
    browL: TINY, browR: TINY,
    mouth: MOUTH.happy,
    lidL: 0, lidR: 0,
    pupilScale: 0,
    browOffsetY: 0,
    headTilt: 4,
    headNod: -7,
    glowIntensity: 0.9,
    breathAmp: 1.8,
  },
  sad: {
    eyeL: EYE.sad,
    eyeR: EYE.sad,
    browL: TINY, browR: TINY,
    mouth: MOUTH.sad,
    lidL: 0, lidR: 0,
    pupilScale: 0,
    browOffsetY: 0,
    headTilt: -5,
    headNod: 8,
    glowIntensity: 0.2,
    breathAmp: 0.6,
  },
  thinking: {
    eyeL: EYE.thinkingS,
    eyeR: EYE.thinkingL,
    browL: TINY, browR: TINY,
    mouth: MOUTH.thinking,
    lidL: 0, lidR: 0,
    pupilScale: 0,
    browOffsetY: 0,
    headTilt: 8,
    headNod: -2,
    glowIntensity: 0.55,
    breathAmp: 0.7,
  },
  listening: {
    eyeL: EYE.listening,
    eyeR: EYE.listening,
    browL: TINY, browR: TINY,
    mouth: MOUTH.listening,
    lidL: 0, lidR: 0,
    pupilScale: 0,
    browOffsetY: 0,
    headTilt: 0,
    headNod: 0,
    glowIntensity: 0.65,
    breathAmp: 1.1,
  },
  speaking: {
    eyeL: EYE.speaking,
    eyeR: EYE.speaking,
    browL: TINY, browR: TINY,
    mouth: MOUTH.speaking,
    lidL: 0, lidR: 0,
    pupilScale: 0,
    browOffsetY: 0,
    headTilt: 1,
    headNod: -2,
    glowIntensity: 0.7,
    breathAmp: 1.3,
  },
  processing: {
    eyeL: EYE.processing,
    eyeR: EYE.processing,
    browL: TINY, browR: TINY,
    mouth: MOUTH.processing,
    lidL: 0, lidR: 0,
    pupilScale: 0,
    browOffsetY: 0,
    headTilt: 0,
    headNod: 0,
    glowIntensity: 0.6,
    breathAmp: 0.5,
  },
  sleeping: {
    eyeL: EYE.sleepingL,
    eyeR: EYE.sleepingR,
    browL: TINY, browR: TINY,
    mouth: MOUTH.sleeping,
    lidL: 0, lidR: 0,
    pupilScale: 0,
    browOffsetY: 0,
    headTilt: -7,
    headNod: 12,
    glowIntensity: 0.15,
    breathAmp: 2.8,
  },
  surprised: {
    eyeL: EYE.surprised,
    eyeR: EYE.surprised,
    browL: TINY, browR: TINY,
    mouth: MOUTH.surprised,
    lidL: 0, lidR: 0,
    pupilScale: 0,
    browOffsetY: 0,
    headTilt: 0,
    headNod: -9,
    glowIntensity: 1.0,
    breathAmp: 0.3,
  },
};
