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

  // Eye socket centers (translate targets for eye groups)
  eyeL: { cx: 148, cy: 126 },
  eyeR: { cx: 252, cy: 126 },

  // Eyebrow centers
  browL: { cx: 148, cy: 86 },
  browR: { cx: 252, cy: 86 },

  // Mouth center
  mouth: { cx: 200, cy: 198 },

  // Glow
  glow: { cx: 200, cy: 138, rx: 155, ry: 85 },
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

// Kawaii timing: MORE bounce, MORE squash, MORE overshoot.
// Charm through exaggerated motion, not subtlety.
export const TRANSITION_TIMING: Record<string, TransitionTiming> = {
  bouncy: {
    anticipation: 0.06,
    action: 0.22,
    overshoot: 0.16,
    settle: 0.3,
    squashAmount: 0.12,
    overshootAmount: 0.18,
  },
  poppy: {
    anticipation: 0.04,
    action: 0.14,
    overshoot: 0.12,
    settle: 0.22,
    squashAmount: 0.15,
    overshootAmount: 0.22,
  },
  soft: {
    anticipation: 0.08,
    action: 0.35,
    overshoot: 0.18,
    settle: 0.4,
    squashAmount: 0.06,
    overshootAmount: 0.1,
  },
  wobbly: {
    anticipation: 0.1,
    action: 0.2,
    overshoot: 0.25,
    settle: 0.5,
    squashAmount: 0.18,
    overshootAmount: 0.25,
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
