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

  // Eye socket centers — wider apart for bigger face presence
  eyeL: { cx: 138, cy: 122 },
  eyeR: { cx: 262, cy: 122 },

  // Eyebrow centers
  browL: { cx: 138, cy: 78 },
  browR: { cx: 262, cy: 78 },

  // Mouth center — slightly lower for proportional spacing
  mouth: { cx: 200, cy: 200 },

  // Glow — wider to match bigger face
  glow: { cx: 200, cy: 135, rx: 175, ry: 100 },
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

// v2 ALIVE timing: BIGGER bounce, JUICIER squash, MORE overshoot.
// Charm through exaggerated motion — every transition feels ALIVE.
export const TRANSITION_TIMING: Record<string, TransitionTiming> = {
  bouncy: {
    anticipation: 0.07,
    action: 0.24,
    overshoot: 0.18,
    settle: 0.35,
    squashAmount: 0.16,
    overshootAmount: 0.24,
  },
  poppy: {
    anticipation: 0.05,
    action: 0.16,
    overshoot: 0.14,
    settle: 0.24,
    squashAmount: 0.2,
    overshootAmount: 0.28,
  },
  soft: {
    anticipation: 0.09,
    action: 0.38,
    overshoot: 0.2,
    settle: 0.45,
    squashAmount: 0.1,
    overshootAmount: 0.15,
  },
  wobbly: {
    anticipation: 0.12,
    action: 0.22,
    overshoot: 0.28,
    settle: 0.55,
    squashAmount: 0.22,
    overshootAmount: 0.32,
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
  sleeping: "soft",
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
