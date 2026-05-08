"use client";

import { useEffect, useRef, useCallback, useState } from "react";
import gsap from "gsap";
import { interpolate } from "flubber";
import {
  type RobotEmotion,
  type RobotFaceProps,
  type EmotionPose,
  FACE,
  TRANSITION_TIMING,
  EMOTION_TIMING,
} from "./types";
import { EMOTION_POSES, EYE_BLINK, MOUTH_SPEAK_OPEN } from "./paths";
import { sampleNoise, type MotionNoise } from "./noise";

// ═══════════════════════════════════════════════════════════════════════════════
// KAWAII MASCOT — Dasai Mochi Style Animation Engine
//
// Design:  Ultra-minimal. Solid white pill eyes. Tiny cute mouth. No detail.
// Charm:   Comes from MOTION — bounce, squash, elastic timing, wobble.
// Feel:    Tiny animated dashboard companion / capsule toy mascot.
//
// Layers (all additive):
// 1. SHAPE — Flubber morphs between kawaii poses
// 2. NOISE — Gentle organic wobble (never perfectly still)
// 3. FLOAT — Soft bouncy idle bob (mascot floating energy)
// 4. BOUNCE — Squash/stretch on transitions (Disney principles)
// 5. BLINK — Cute quick squish blinks
// 6. SPEAK — Tiny mouth oscillation
// ═══════════════════════════════════════════════════════════════════════════════

function clamp(v: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, v));
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

type MorphFn = (t: number) => string;

function createMorph(from: string, to: string): MorphFn {
  return interpolate(from, to, { maxSegmentLength: 6 });
}

// ─── Kawaii Face Anchors (chibi proportions: features close together) ─────────
const ANCHORS = {
  eyeL: { x: 162, y: 125 },
  eyeR: { x: 238, y: 125 },
  mouth: { x: 200, y: 176 },
};

// ─── Component ───────────────────────────────────────────────────────────────

export function RobotFace({
  emotion,
  energy = 0.7,
  speaking = false,
  tracking = false,
  className,
}: RobotFaceProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  // Live state
  const stateRef = useRef({
    eyeL: EMOTION_POSES.idle.eyeL,
    eyeR: EMOTION_POSES.idle.eyeR,
    mouth: EMOTION_POSES.idle.mouth,
    headTilt: 0,
    headNod: 0,
    glowIntensity: 0.45,
    squashX: 1,
    squashY: 1,
  });

  // Morphs
  const morphsRef = useRef<{ eyeL: MorphFn; eyeR: MorphFn; mouth: MorphFn } | null>(null);
  const speakMorphRef = useRef<{ open: MorphFn } | null>(null);
  const blinkMorphRef = useRef<{ closeL: MorphFn; closeR: MorphFn; openL: MorphFn; openR: MorphFn } | null>(null);

  const [, setTick] = useState(0);
  const emotionRef = useRef<RobotEmotion>(emotion);
  const prevEmotionRef = useRef<RobotEmotion>(emotion);
  const speakingRef = useRef(speaking);
  const energyRef = useRef(energy);
  const trackingRef = useRef(tracking);
  const pointerRef = useRef({ x: 0, y: 0 });
  const transitionTl = useRef<gsap.core.Timeline | null>(null);
  const blinkTimeout = useRef<gsap.core.Tween | null>(null);
  const isBlinking = useRef(false);
  const speakPhase = useRef(0);
  const timeRef = useRef(0);
  const targetPoseRef = useRef<EmotionPose>(EMOTION_POSES.idle);

  emotionRef.current = emotion;
  speakingRef.current = speaking || emotion === "speaking";
  energyRef.current = clamp(energy, 0, 1);
  trackingRef.current = tracking;

  // ─── Render Loop ───────────────────────────────────────────────────────
  useEffect(() => {
    const onTick = () => {
      timeRef.current = gsap.ticker.time;
      setTick((t) => t + 1);
    };
    gsap.ticker.add(onTick);
    return () => gsap.ticker.remove(onTick);
  }, []);

  // ─── EMOTION TRANSITION (bouncy kawaii style) ──────────────────────────
  useEffect(() => {
    if (emotion === prevEmotionRef.current) return;

    const fromPose = targetPoseRef.current;
    const toPose = EMOTION_POSES[emotion] ?? EMOTION_POSES.idle;
    targetPoseRef.current = toPose;
    prevEmotionRef.current = emotion;

    morphsRef.current = {
      eyeL: createMorph(fromPose.eyeL, toPose.eyeL),
      eyeR: createMorph(fromPose.eyeR, toPose.eyeR),
      mouth: createMorph(fromPose.mouth, toPose.mouth),
    };

    blinkMorphRef.current = {
      closeL: createMorph(toPose.eyeL, EYE_BLINK),
      closeR: createMorph(toPose.eyeR, EYE_BLINK),
      openL: createMorph(EYE_BLINK, toPose.eyeL),
      openR: createMorph(EYE_BLINK, toPose.eyeR),
    };

    speakMorphRef.current = {
      open: createMorph(toPose.mouth, MOUTH_SPEAK_OPEN),
    };

    const timingKey = EMOTION_TIMING[emotion] ?? "bouncy";
    const timing = TRANSITION_TIMING[timingKey] ?? TRANSITION_TIMING.bouncy;

    transitionTl.current?.kill();
    const s = stateRef.current;
    const morphProxy = { t: 0 };

    // Kawaii bounce timeline: big squash → pop → wobble settle
    transitionTl.current = gsap.timeline()
      // SQUASH anticipation
      .to(s, {
        squashX: 1 + timing.squashAmount,
        squashY: 1 - timing.squashAmount,
        duration: timing.anticipation,
        ease: "power2.in",
      })
      // POP — morph + stretch
      .to(morphProxy, {
        t: 1,
        duration: timing.action,
        ease: "back.out(1.4)",
        onUpdate() {
          const mt = morphProxy.t;
          if (morphsRef.current) {
            s.eyeL = morphsRef.current.eyeL(mt);
            s.eyeR = morphsRef.current.eyeR(mt);
            if (!speakingRef.current) {
              s.mouth = morphsRef.current.mouth(mt);
            }
          }
          s.headTilt = lerp(fromPose.headTilt, toPose.headTilt, mt);
          s.headNod = lerp(fromPose.headNod, toPose.headNod, mt);
          s.glowIntensity = lerp(fromPose.glowIntensity, toPose.glowIntensity, mt);
        },
      }, timing.anticipation * 0.4)
      // OVERSHOOT bounce
      .to(s, {
        squashX: 1 - timing.overshootAmount * 0.6,
        squashY: 1 + timing.overshootAmount * 0.6,
        duration: timing.overshoot,
        ease: "power2.out",
      })
      // SETTLE with elastic wobble
      .to(s, {
        squashX: 1,
        squashY: 1,
        duration: timing.settle,
        ease: "elastic.out(1.2, 0.35)",
      });

  }, [emotion]);

  // ─── CUTE BLINK (quick squish) ─────────────────────────────────────────
  const scheduleBlink = useCallback(() => {
    blinkTimeout.current?.kill();
    if (emotionRef.current === "sleeping") return;

    const delay = 2.0 + Math.random() * 3.0;
    blinkTimeout.current = gsap.delayedCall(delay, () => {
      if (emotionRef.current === "sleeping" || isBlinking.current) return;
      if (!blinkMorphRef.current) return;

      isBlinking.current = true;
      const s = stateRef.current;
      const { closeL, closeR, openL, openR } = blinkMorphRef.current;
      const bp = { t: 0 };

      gsap.timeline({
        onComplete() { isBlinking.current = false; scheduleBlink(); }
      })
        // Quick shut
        .to(bp, {
          t: 1,
          duration: 0.05,
          ease: "power3.in",
          onUpdate() { s.eyeL = closeL(bp.t); s.eyeR = closeR(bp.t); },
        })
        // Tiny hold
        .to({}, { duration: 0.03 })
        // Bouncy open
        .to(bp, {
          t: 0,
          duration: 0.18,
          ease: "elastic.out(1.1, 0.4)",
          onUpdate() { s.eyeL = openL(1 - bp.t); s.eyeR = openR(1 - bp.t); },
        });
    });
  }, []);

  useEffect(() => {
    scheduleBlink();
    return () => { blinkTimeout.current?.kill(); };
  }, [emotion, scheduleBlink]);

  // ─── SPEAKING (tiny cute mouth bounce) ─────────────────────────────────
  useEffect(() => {
    const onSpeak = () => {
      if (!speakingRef.current || !speakMorphRef.current) return;
      speakPhase.current += 0.07;
      const t = speakPhase.current;
      const wave = 0.3 + Math.sin(t * 4.2) * 0.28 + Math.sin(t * 8.5) * 0.15 + Math.random() * 0.04;
      stateRef.current.mouth = speakMorphRef.current.open(clamp(wave, 0, 1) * 0.65);
    };
    gsap.ticker.add(onSpeak);
    return () => gsap.ticker.remove(onSpeak);
  }, []);

  // Decay mouth when not speaking
  useEffect(() => {
    const onDecay = () => {
      if (speakingRef.current) return;
      const target = targetPoseRef.current;
      const s = stateRef.current;
      if (s.mouth !== target.mouth) {
        try {
          const decay = createMorph(s.mouth, target.mouth);
          s.mouth = decay(0.18);
        } catch { s.mouth = target.mouth; }
      }
    };
    gsap.ticker.add(onDecay);
    return () => gsap.ticker.remove(onDecay);
  }, []);

  // ─── POINTER TRACKING ──────────────────────────────────────────────────
  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!trackingRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const tx = clamp((e.clientX - rect.left) / rect.width - 0.5, -0.5, 0.5) * 2;
    const ty = clamp((e.clientY - rect.top) / rect.height - 0.5, -0.5, 0.5) * 2;
    gsap.to(pointerRef.current, { x: tx, y: ty, duration: 0.3, ease: "back.out(1.5)", overwrite: true });
  }, []);

  const handlePointerLeave = useCallback(() => {
    gsap.to(pointerRef.current, { x: 0, y: 0, duration: 0.6, ease: "elastic.out(1, 0.5)", overwrite: true });
  }, []);

  // ─── RENDER ────────────────────────────────────────────────────────────
  const s = stateRef.current;
  const t = timeRef.current;
  const e = energyRef.current;

  // Gentle noise (mascot wobble)
  const noise: MotionNoise = sampleNoise(t, e * 0.6);

  // Cute floating bob (bouncy sine)
  const floatY = Math.sin(t * 1.6) * 3.5 + Math.sin(t * 2.3) * 1.5;
  const floatTilt = Math.sin(t * 1.1) * 0.8;
  const breathAmp = targetPoseRef.current.breathAmp ?? 1;

  // Speaking micro-nod (tiny bouncy head movement when talking)
  const speakNod = speakingRef.current ? Math.sin(t * 5.5) * 1.2 + Math.sin(t * 8.3) * 0.6 : 0;

  // Tracking offset (moves whole face slightly toward pointer)
  const ptr = pointerRef.current;
  const trackX = (tracking ? ptr.x * 8 : 0) + noise.headX * 0.5;
  const trackY = (tracking ? ptr.y * 4 : 0);

  // Composite transform
  const headX = trackX + noise.headX * 0.4;
  const headY = s.headNod + floatY * breathAmp * 0.5 + noise.headY * 0.4 + trackY + speakNod;
  const headTilt = s.headTilt + floatTilt + noise.headTilt * 0.5;
  const headScaleX = s.squashX;
  const headScaleY = s.squashY;

  const headTransform = [
    `translate(${FACE.cx + headX}, ${FACE.cy + headY})`,
    `rotate(${headTilt})`,
    `scale(${headScaleX}, ${headScaleY})`,
    `translate(${-FACE.cx}, ${-FACE.cy})`,
  ].join(" ");

  return (
    <div
      ref={containerRef}
      className={className}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{ cursor: "crosshair" }}
    >
      <svg viewBox={FACE.viewBox} className="robot-face-svg" role="img" aria-label="ROBBIE kawaii mascot">
        <defs>
          {/* Subtle soft glow for eye warmth */}
          <filter id="rf-eyeGlow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="3" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Clean dark background — no glow, no gradient */}
        <rect width="400" height="300" rx="40" fill="#060d0f" />

        {/* ── Face group ──────────────────────────────────────────── */}
        <g transform={headTransform}>

          {/* ── LEFT EYE — solid white blob ─────────────────────────── */}
          <g transform={`translate(${ANCHORS.eyeL.x}, ${ANCHORS.eyeL.y})`} filter="url(#rf-eyeGlow)">
            <path d={s.eyeL} fill="#ffffff" />
          </g>

          {/* ── RIGHT EYE — solid white blob ────────────────────────── */}
          <g transform={`translate(${ANCHORS.eyeR.x}, ${ANCHORS.eyeR.y})`} filter="url(#rf-eyeGlow)">
            <path d={s.eyeR} fill="#ffffff" />
          </g>

          {/* ── MOUTH — tiny cute shape ─────────────────────────────── */}
          <g transform={`translate(${ANCHORS.mouth.x}, ${ANCHORS.mouth.y})`}>
            <path
              d={s.mouth}
              fill="none"
              stroke="#ffffff"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>

          {/* ── Blush marks ──────────────────────────────────────────── */}
          {(emotion === "happy" || emotion === "speaking" || emotion === "listening") && (
            <g opacity={emotion === "happy" ? 0.35 : 0.2}>
              <ellipse cx={ANCHORS.eyeL.x - 6} cy={ANCHORS.eyeL.y + 22} rx="9" ry="5" fill="#ff8ab5" />
              <ellipse cx={ANCHORS.eyeR.x + 6} cy={ANCHORS.eyeR.y + 22} rx="9" ry="5" fill="#ff8ab5" />
            </g>
          )}

          {/* ── Happy sparkles ✦ ──────────────────────────────────────── */}
          {emotion === "happy" && <HappySparkles time={t} />}

          {/* ── Sleeping Zz ───────────────────────────────────────────── */}
          {emotion === "sleeping" && <SleepingZz time={t} />}

          {/* ── Surprised burst ────────────────────────────────────────── */}
          {emotion === "surprised" && <SurprisedBurst time={t} />}

          {/* ── Processing dots ──────────────────────────────────────── */}
          {emotion === "processing" && <ProcessingDots time={t} />}
        </g>

      </svg>
    </div>
  );
}

// ─── Kawaii Decorations ──────────────────────────────────────────────────────

function HappySparkles({ time }: { time: number }) {
  // Tiny animated sparkles around the face
  const s1 = Math.sin(time * 3) * 0.4 + 0.6;
  const s2 = Math.sin(time * 3 + 2) * 0.4 + 0.6;
  const s3 = Math.sin(time * 2.5 + 1) * 0.4 + 0.6;
  const y1 = Math.sin(time * 2) * 3;
  const y2 = Math.sin(time * 2.3 + 1) * 3;

  return (
    <g opacity={0.7}>
      {/* Star-cross sparkles */}
      <g transform={`translate(${ANCHORS.eyeR.x + 32}, ${ANCHORS.eyeL.y - 18 + y1}) scale(${s1})`}>
        <line x1="-4" y1="0" x2="4" y2="0" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="0" y1="-4" x2="0" y2="4" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />
      </g>
      <g transform={`translate(${ANCHORS.eyeL.x - 28}, ${ANCHORS.eyeL.y - 10 + y2}) scale(${s2})`}>
        <line x1="-3" y1="0" x2="3" y2="0" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" />
        <line x1="0" y1="-3" x2="0" y2="3" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" />
      </g>
      <g transform={`translate(${ANCHORS.eyeR.x + 18}, ${ANCHORS.mouth.y + 6}) scale(${s3})`}>
        <line x1="-2.5" y1="0" x2="2.5" y2="0" stroke="#ffffff" strokeWidth="1" strokeLinecap="round" />
        <line x1="0" y1="-2.5" x2="0" y2="2.5" stroke="#ffffff" strokeWidth="1" strokeLinecap="round" />
      </g>
    </g>
  );
}

function SleepingZz({ time }: { time: number }) {
  // Animated floating "Z z z" — drifting upward and fading
  const cycle = (time * 0.6) % 3; // 0-3 repeating
  const z1y = -cycle * 14;
  const z1o = Math.max(0, 1 - cycle * 0.35);
  const z2y = -((cycle + 1) % 3) * 14;
  const z2o = Math.max(0, 1 - ((cycle + 1) % 3) * 0.35);
  const z3y = -((cycle + 2) % 3) * 14;
  const z3o = Math.max(0, 1 - ((cycle + 2) % 3) * 0.35);

  return (
    <g transform={`translate(${ANCHORS.eyeR.x + 28}, ${ANCHORS.eyeR.y - 12})`}>
      <text x={0}  y={z1y}      fill="#ffffff" opacity={z1o * 0.7} fontSize="14" fontWeight="bold" fontFamily="sans-serif">Z</text>
      <text x={10} y={z2y - 4}  fill="#ffffff" opacity={z2o * 0.5} fontSize="11" fontWeight="bold" fontFamily="sans-serif">z</text>
      <text x={18} y={z3y - 8}  fill="#ffffff" opacity={z3o * 0.35} fontSize="9"  fontWeight="bold" fontFamily="sans-serif">z</text>
    </g>
  );
}

function SurprisedBurst({ time }: { time: number }) {
  // Tiny shock lines radiating outward — anime style
  const pulse = 0.7 + Math.sin(time * 6) * 0.3;

  return (
    <g opacity={pulse * 0.5}>
      {/* Short lines radiating from above head */}
      <line x1={ANCHORS.eyeL.x - 16} y1={ANCHORS.eyeL.y - 42} x2={ANCHORS.eyeL.x - 22} y2={ANCHORS.eyeL.y - 52} stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />
      <line x1={200} y1={ANCHORS.eyeL.y - 48} x2={200} y2={ANCHORS.eyeL.y - 58} stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />
      <line x1={ANCHORS.eyeR.x + 16} y1={ANCHORS.eyeR.y - 42} x2={ANCHORS.eyeR.x + 22} y2={ANCHORS.eyeR.y - 52} stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />
    </g>
  );
}

function ProcessingDots({ time }: { time: number }) {
  const y1 = Math.sin(time * 5) * 5;
  const y2 = Math.sin(time * 5 + 1.3) * 5;
  const y3 = Math.sin(time * 5 + 2.6) * 5;

  return (
    <g transform={`translate(${ANCHORS.mouth.x}, ${ANCHORS.mouth.y + 20})`}>
      <circle cx={-12} cy={y1} r="3" fill="#ffffff" opacity={0.4 + Math.sin(time * 5) * 0.3} />
      <circle cx={0}   cy={y2} r="3" fill="#ffffff" opacity={0.4 + Math.sin(time * 5 + 1.3) * 0.3} />
      <circle cx={12}  cy={y3} r="3" fill="#ffffff" opacity={0.4 + Math.sin(time * 5 + 2.6) * 0.3} />
    </g>
  );
}

