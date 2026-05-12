// ═══════════════════════════════════════════════════════════════════════════════
// CHARACTER ANIMATION SYSTEM — Types
// Philosophy: This is a LIVING CHARACTER, not a UI widget.
// Every type serves the goal of cinematic, emotionally alive motion.
// ═══════════════════════════════════════════════════════════════════════════════

export type RobotEmotion =
  | "idle"
  | "happy"
  | "sad"
  | "thinking"
  | "listening"
  | "speaking"
  | "processing"
  | "sleeping"
  | "surprised";

export const EMOTIONS: RobotEmotion[] = [
  "idle", "happy", "sad", "thinking", "listening",
  "speaking", "processing", "sleeping", "surprised",
];

export const EMOTION_LABELS: Record<RobotEmotion, string> = {
  idle: "Idle", happy: "Happy", sad: "Sad", thinking: "Thinking",
  listening: "Listening", speaking: "Speaking", processing: "Processing",
  sleeping: "Sleeping", surprised: "Surprised",
};

// ─── Emotion Shape Pose ──────────────────────────────────────────────────────
// Each emotion is defined as a collection of SVG PATHS.
// Flubber morphs between these shapes for liquid transitions.

export interface EmotionPose {
  eyeL: string;       // Left eye outline path (local coords, centered at 0,0)
  eyeR: string;       // Right eye outline path
  browL: string;      // Left eyebrow path
  browR: string;      // Right eyebrow path
  mouth: string;      // Mouth shape (closed path for Flubber compatibility)
  lidL: number;       // 0..1 eyelid closure factor
  lidR: number;

  // Scalar modifiers for additive layers
  pupilScale: number;
  browOffsetY: number;
  headTilt: number;
  headNod: number;
  glowIntensity: number;
  breathAmp: number;   // how much breathing affects this emotion
}

// ─── Anatomy Anchors ─────────────────────────────────────────────────────────
// FIXED positions. Shapes are morphed, not moved.

export const FACE = {
  viewBox: "0 0 400 300",
  cx: 200,
  cy: 150,

  // Eye socket centers — close together for compact Dasai Mochi face
  eyeL: { cx: 145, cy: 118 },
  eyeR: { cx: 255, cy: 118 },

  // Eyebrow centers (unused — kept for compat)
  browL: { cx: 145, cy: 76 },
  browR: { cx: 255, cy: 76 },

  // Mouth center — slightly higher for tight mascot composition
  mouth: { cx: 200, cy: 185 },

  // Glow — warm halo behind compact face
  glow: { cx: 200, cy: 132, rx: 165, ry: 100 },
} as const;

// ─── Transition Timing ───────────────────────────────────────────────────────
// Cinematic timing: anticipation → action → overshoot → settle

export interface TransitionTiming {
  anticipation: number;  // duration (seconds)
  action: number;
  overshoot: number;
  settle: number;
  // How much squash during anticipation (0..1)
  squashAmount: number;
  // How much overshoot past target (0..1)
  overshootAmount: number;
}

// v3 MOCHI timing: Jelly-like squash/stretch. Exaggerated overshoot.
// Everything feels soft, squishy, toy-like — Dasai Mochi energy.
export const TRANSITION_TIMING: Record<string, TransitionTiming> = {
  bouncy: {
    anticipation: 0.06,
    action: 0.22,
    overshoot: 0.2,
    settle: 0.4,
    squashAmount: 0.22,
    overshootAmount: 0.3,
  },
  poppy: {
    anticipation: 0.04,
    action: 0.14,
    overshoot: 0.16,
    settle: 0.28,
    squashAmount: 0.26,
    overshootAmount: 0.34,
  },
  soft: {
    anticipation: 0.08,
    action: 0.34,
    overshoot: 0.22,
    settle: 0.5,
    squashAmount: 0.14,
    overshootAmount: 0.2,
  },
  wobbly: {
    anticipation: 0.1,
    action: 0.2,
    overshoot: 0.3,
    settle: 0.6,
    squashAmount: 0.28,
    overshootAmount: 0.38,
  },
};

// Which timing profile each emotion transition uses
export const EMOTION_TIMING: Record<RobotEmotion, string> = {
  idle: "soft",
  happy: "poppy",
    sad: "soft",
  thinking: "bouncy",
  listening: "bouncy",
  speaking: "poppy",
  processing: "bouncy",
  sleeping: "wobbly",
  surprised: "wobbly",
};

// ─── Props ───────────────────────────────────────────────────────────────────

export interface RobotFaceProps {
  emotion: RobotEmotion;
  energy?: number;      // 0..1 — life/idle amplitude
  speaking?: boolean;
  tracking?: boolean;
  className?: string;
}

export interface RobotFacePreviewProps {
  emotion: string;
  energy: number;
  speaking: boolean;
  tracking: boolean;
  onEmotionChange?: (emotion: RobotEmotion) => void;
  onSpeakingChange?: (speaking: boolean) => void;
  onTrackingChange?: (tracking: boolean) => void;
}
