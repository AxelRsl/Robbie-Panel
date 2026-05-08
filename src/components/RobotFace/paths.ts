// ═══════════════════════════════════════════════════════════════════════════════
// KAWAII MASCOT SHAPE LIBRARY — Dasai Mochi Style
//
// Design rules:
// • Eyes = solid white pill/capsule blobs (NO pupils, NO iris, NO detail)
// • Mouth = tiny minimal curves (uwu style)
// • No eyebrows — charm comes from MOTION not detail
// • All paths in LOCAL coords (centered at 0,0)
// • Consistent 4-curve structure for smooth Flubber morphing
//
// Visual references: Dasai Mochi, Tamagotchi, Sanrio, capsule toys
// ═══════════════════════════════════════════════════════════════════════════════

import type { RobotEmotion, EmotionPose } from "./types";

// ─── Eye Paths ───────────────────────────────────────────────────────────────
// Large pill-shaped solid white blobs. NO internal detail.
// ~34px wide, ~50px tall at neutral. Shape only — fill is always solid white.

const EYE = {
  // Neutral: tall rounded capsule
  idle:      "M -15 -24 C -15 -34 15 -34 15 -24 L 15 24 C 15 34 -15 34 -15 24 Z",
  // Happy: true kawaii ^_^ arc — thick upward bridge, flat bottom
  happy:     "M -20 8 C -20 -12 -8 -16 0 -16 C 8 -16 20 -12 20 8 C 12 5 -12 5 -20 8 Z",
  // Sad: slightly smaller, droopier, rounder
  sad:       "M -14 -20 C -14 -30 14 -30 14 -20 L 14 20 C 14 30 -14 30 -14 20 Z",
  // Thinking: smaller pill (left eye), normal (right eye)
  thinkingS: "M -12 -18 C -12 -26 12 -26 12 -18 L 12 18 C 12 26 -12 26 -12 18 Z",
  thinkingL: "M -15 -24 C -15 -34 15 -34 15 -24 L 15 24 C 15 34 -15 34 -15 24 Z",
  // Listening: slightly wider, alert
  listening: "M -17 -26 C -17 -36 17 -36 17 -26 L 17 26 C 17 36 -17 36 -17 26 Z",
  // Speaking: lively engaged capsule — slightly wider, slightly shorter
  speaking:  "M -16 -22 C -16 -32 16 -32 16 -22 L 16 22 C 16 32 -16 32 -16 22 Z",
  // Processing: narrow focused
  processing:"M -12 -22 C -12 -30 12 -30 12 -22 L 12 22 C 12 30 -12 30 -12 22 Z",
  // Sleeping: relaxed crescent moons — gentle downward arcs (peaceful closed eyes)
  sleeping:  "M -18 4 C -14 -8 14 -8 18 4 C 12 1 -12 1 -18 4 Z",
  // Surprised: HUGE cartoon circles — exaggerated shock
  surprised: "M -26 0 C -26 -28 26 -28 26 0 C 26 28 -26 28 -26 0 Z",
};

// Blink shape: flat squished slit (same for all emotions)
export const EYE_BLINK = "M -16 -2 C -16 -5 16 -5 16 -2 L 16 2 C 16 5 -16 5 -16 2 Z";

// ─── Mouth Paths ─────────────────────────────────────────────────────────────
// TINY. Max ~20px wide. Simple cute curves. All closed for Flubber.

const MOUTH = {
  // Tiny gentle smile
  idle:       "M -10 0 C -6 0 6 0 10 0 C 6 6 -6 6 -10 0 Z",
  // Happy: big uwu "w" mouth — pronounced cat mouth
  happy:      "M -16 -1 C -10 -1 -5 5 0 5 C 5 5 10 -1 16 -1 C 12 9 -12 9 -16 -1 Z",
  // Tiny sad frown
  sad:        "M -9 3 C -5 3 5 3 9 3 C 5 -3 -5 -3 -9 3 Z",
  // Thinking: tiny offset squiggle
  thinking:   "M -8 1 C -4 -2 4 2 8 -1 C 5 4 -5 5 -8 1 Z",
  // Listening: small neutral open
  listening:  "M -8 0 C -4 -1 4 -1 8 0 C 4 4 -4 4 -8 0 Z",
  // Speaking: cute dynamic open — speech layer oscillates
  speaking:   "M -11 -2 C -6 -6 6 -6 11 -2 C 6 6 -6 6 -11 -2 Z",
  // Processing: tiny dot
  processing: "M -5 0 C -5 -3 5 -3 5 0 C 5 3 -5 3 -5 0 Z",
  // Sleeping: tiny peaceful bubble
  sleeping:   "M -5 0 C -5 -4 5 -4 5 0 C 5 4 -5 4 -5 0 Z",
  // Surprised: round "o" — slightly bigger for cartoon shock
  surprised:  "M -9 0 C -9 -9 9 -9 9 0 C 9 9 -9 9 -9 0 Z",
};

// Speaking oscillation targets — cute open/close
export const MOUTH_SPEAK_OPEN = "M -13 -4 C -7 -10 7 -10 13 -4 C 7 8 -7 8 -13 -4 Z";
export const MOUTH_SPEAK_CLOSED = "M -8 0 C -4 -2 4 -2 8 0 C 4 4 -4 4 -8 0 Z";

// ─── Blush mark (optional decorative) ────────────────────────────────────────
export const BLUSH_DOT = "M -4 0 C -4 -3 4 -3 4 0 C 4 3 -4 3 -4 0 Z";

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
    glowIntensity: 0.45,
    breathAmp: 1,
  },
  happy: {
    eyeL: EYE.happy,
    eyeR: EYE.happy,
    browL: TINY, browR: TINY,
    mouth: MOUTH.happy,
    lidL: 0, lidR: 0,
    pupilScale: 0,
    browOffsetY: 0,
    headTilt: 2,
    headNod: -4,
    glowIntensity: 0.8,
    breathAmp: 1.4,
  },
  sad: {
    eyeL: EYE.sad,
    eyeR: EYE.sad,
    browL: TINY, browR: TINY,
    mouth: MOUTH.sad,
    lidL: 0, lidR: 0,
    pupilScale: 0,
    browOffsetY: 0,
    headTilt: -3,
    headNod: 5,
    glowIntensity: 0.25,
    breathAmp: 0.7,
  },
  thinking: {
    eyeL: EYE.thinkingS,
    eyeR: EYE.thinkingL,
    browL: TINY, browR: TINY,
    mouth: MOUTH.thinking,
    lidL: 0, lidR: 0,
    pupilScale: 0,
    browOffsetY: 0,
    headTilt: 5,
    headNod: -1,
    glowIntensity: 0.5,
    breathAmp: 0.8,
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
    glowIntensity: 0.6,
    breathAmp: 0.9,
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
    headNod: -1,
    glowIntensity: 0.65,
    breathAmp: 1.1,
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
    glowIntensity: 0.55,
    breathAmp: 0.6,
  },
  sleeping: {
    eyeL: EYE.sleeping,
    eyeR: EYE.sleeping,
    browL: TINY, browR: TINY,
    mouth: MOUTH.sleeping,
    lidL: 0, lidR: 0,
    pupilScale: 0,
    browOffsetY: 0,
    headTilt: -3,
    headNod: 8,
    glowIntensity: 0.15,
    breathAmp: 1.8,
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
    headNod: -6,
    glowIntensity: 0.9,
    breathAmp: 0.4,
  },
};
