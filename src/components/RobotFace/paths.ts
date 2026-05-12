// ═══════════════════════════════════════════════════════════════════════════════
// KAWAII MASCOT SHAPE LIBRARY — v2 "ALIVE" Edition
//
// Design rules:
// • Eyes = large soft pill/capsule blobs — BOLD presence, NOT small
// • Mouth = filled mochi-blob shapes with VOLUME — NOT thin strokes
// • No eyebrows — charm comes from MOTION not detail
// • All paths in LOCAL coords (centered at 0,0)
// • Consistent closed-path structure for smooth Flubber morphing
// • ~35% larger than v1 — fills the viewport, commands attention
//
// Visual references: Dasai Mochi, companion robots, kawaii AI mascots
// ═══════════════════════════════════════════════════════════════════════════════

import type { RobotEmotion, EmotionPose } from "./types";

// ─── Eye Paths ───────────────────────────────────────────────────────────────
// Chunky pill-shaped solid white blobs. ~46px wide, ~68px tall at neutral.
// Bold, squishy, marshmallow-like. BIG PRESENCE on screen.

const EYE = {
  // Neutral: tall chunky capsule — confident, alive
  idle:      "M -21 -33 C -21 -47 21 -47 21 -33 L 21 33 C 21 47 -21 47 -21 33 Z",
  // Happy: BIG kawaii ^_^ arc — thick joyful bridge, squished bottom
  happy:     "M -27 10 C -27 -16 -11 -22 0 -22 C 11 -22 27 -16 27 10 C 16 6 -16 6 -27 10 Z",
  // Sad: droopy, slightly smaller, rounder — puppy eyes
  sad:       "M -19 -28 C -19 -42 19 -42 19 -28 L 19 28 C 19 42 -19 42 -19 28 Z",
  // Thinking: asymmetric — left squinted, right normal
  thinkingS: "M -16 -24 C -16 -36 16 -36 16 -24 L 16 24 C 16 36 -16 36 -16 24 Z",
  thinkingL: "M -21 -33 C -21 -47 21 -47 21 -33 L 21 33 C 21 47 -21 47 -21 33 Z",
  // Listening: wide alert capsules — attentive, slightly taller
  listening: "M -23 -36 C -23 -50 23 -50 23 -36 L 23 36 C 23 50 -23 50 -23 36 Z",
  // Speaking: lively engaged — slightly squished, energetic
  speaking:  "M -22 -30 C -22 -44 22 -44 22 -30 L 22 30 C 22 44 -22 44 -22 30 Z",
  // Processing: narrow focused — concentrated scan
  processing:"M -16 -30 C -16 -42 16 -42 16 -30 L 16 30 C 16 42 -16 42 -16 30 Z",
  // Sleeping: relaxed crescent moons — soft peaceful arcs, thicker than v1
  sleeping:  "M -24 5 C -19 -12 19 -12 24 5 C 16 1 -16 1 -24 5 Z",
  // Surprised: HUGE cartoon circles — maximum shock
  surprised: "M -35 0 C -35 -38 35 -38 35 0 C 35 38 -35 38 -35 0 Z",
};

// Blink shape: wider soft slit
export const EYE_BLINK = "M -22 -3 C -22 -7 22 -7 22 -3 L 22 3 C 22 7 -22 7 -22 3 Z";

// ─── Mouth Paths ─────────────────────────────────────────────────────────────
// FILLED mochi-blob shapes. Soft, rounded, squishy, marshmallow-like.
// ~35% larger than v1. VOLUME and THICKNESS — visible from across the room.

const MOUTH = {
  // Soft rounded capsule smile — gentle curve with blob thickness
  idle:       "M -14 -3 C -14 -7 -8 -9 0 -9 C 8 -9 14 -7 14 -3 C 14 3 8 8 0 8 C -8 8 -14 3 -14 -3 Z",
  // Happy: chunky wide gummy grin — BIG rounded blob smile
  happy:      "M -22 -4 C -22 -10 -11 -12 0 -12 C 11 -12 22 -10 22 -4 C 22 6 14 14 0 14 C -14 14 -22 6 -22 -4 Z",
  // Sad: soft downward pout blob — still cute and rounded
  sad:        "M -11 -4 C -11 -7 -6 -7 0 -7 C 6 -7 11 -7 11 -4 C 11 0 6 5 0 5 C -6 5 -11 0 -11 -4 Z",
  // Thinking: offset squishy blob — asymmetric wobble
  thinking:   "M -10 -3 C -10 -7 -4 -8 2 -8 C 7 -7 11 -6 11 -3 C 11 3 6 7 0 6 C -6 7 -10 3 -10 -3 Z",
  // Listening: rounded neutral blob — soft attentive
  listening:  "M -11 -4 C -11 -8 -6 -10 0 -10 C 6 -10 11 -8 11 -4 C 11 2 6 6 0 6 C -6 6 -11 2 -11 -4 Z",
  // Speaking: bouncy open blob — dynamic rounded capsule
  speaking:   "M -15 -5 C -15 -11 -7 -14 0 -14 C 7 -14 15 -11 15 -5 C 15 4 8 11 0 11 C -8 11 -15 4 -15 -5 Z",
  // Processing: small round mochi dot
  processing: "M -7 -4 C -7 -8 7 -8 7 -4 C 7 2 4 6 0 6 C -4 6 -7 2 -7 -4 Z",
  // Sleeping: tiny peaceful bubble
  sleeping:   "M -7 -4 C -7 -8 7 -8 7 -4 C 7 3 4 7 0 7 C -4 7 -7 3 -7 -4 Z",
  // Surprised: big round "O" — exaggerated cartoon shock
  surprised:  "M -14 -6 C -14 -14 14 -14 14 -6 C 14 6 8 14 0 14 C -8 14 -14 6 -14 -6 Z",
};

// Speaking oscillation targets — chunky open/close blob
export const MOUTH_SPEAK_OPEN = "M -19 -7 C -19 -16 -8 -19 0 -19 C 8 -19 19 -16 19 -7 C 19 7 11 16 0 16 C -11 16 -19 7 -19 -7 Z";
export const MOUTH_SPEAK_CLOSED = "M -10 -3 C -10 -6 10 -6 10 -3 C 10 2 6 4 0 4 C -6 4 -10 2 -10 -3 Z";

// ─── Blush mark (optional decorative) ────────────────────────────────────────
export const BLUSH_DOT = "M -5 0 C -5 -4 5 -4 5 0 C 5 4 -5 4 -5 0 Z";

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
    headTilt: 3,
    headNod: -6,
    glowIntensity: 0.9,
    breathAmp: 1.6,
  },
  sad: {
    eyeL: EYE.sad,
    eyeR: EYE.sad,
    browL: TINY, browR: TINY,
    mouth: MOUTH.sad,
    lidL: 0, lidR: 0,
    pupilScale: 0,
    browOffsetY: 0,
    headTilt: -4,
    headNod: 7,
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
    headTilt: 7,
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
    breathAmp: 1.0,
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
    breathAmp: 1.2,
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
    eyeL: EYE.sleeping,
    eyeR: EYE.sleeping,
    browL: TINY, browR: TINY,
    mouth: MOUTH.sleeping,
    lidL: 0, lidR: 0,
    pupilScale: 0,
    browOffsetY: 0,
    headTilt: -4,
    headNod: 10,
    glowIntensity: 0.12,
    breathAmp: 2.2,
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
    headNod: -8,
    glowIntensity: 1.0,
    breathAmp: 0.3,
  },
};
