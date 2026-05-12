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
// KAWAII MASCOT — v2 "ALIVE" Animation Engine
//
// Design:  Bold presence. Large expressive eyes. Filled mochi-blob mouth.
// Charm:   ALIVE motion — elastic, organic, never still. Soul in every frame.
// Feel:    Premium companion robot / sci-fi kawaii mascot.
//
// Layers (all additive):
// 1. SHAPE — Flubber morphs between expressive kawaii poses
// 2. NOISE — Visible organic wobble (always alive, never static)
// 3. FLOAT — Multi-layered bouncy bob (breath + drift + float)
// 4. BOUNCE — Juicy squash/stretch on transitions (Disney principles)
// 5. BLINK — Cute quick squish blinks with winks + double blinks
// 6. SPEAK — Expressive mouth oscillation with body bounce
// 7. ANTIC — Randomized idle curiosity reactions
// 8. GLOW  — OLED ambient bloom that responds to emotion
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

// ─── Face Anchors (v4 compact Dasai Mochi mascot) ───────────────────
const ANCHORS = {
  eyeL: { x: 145, y: 118 },
  eyeR: { x: 255, y: 118 },
  mouth: { x: 200, y: 185 },
};

const randomBetween = (min: number, max: number) => min + Math.random() * (max - min);

// ─── Component ───────────────────────────────────────────────────────────────

export function RobotFace({
  emotion,
  energy = 0.7,
  speaking = false,
  tracking = false,
  className,
}: RobotFaceProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const initialPose = EMOTION_POSES[emotion] ?? EMOTION_POSES.idle;

  // Live state
  const stateRef = useRef({
    eyeL: initialPose.eyeL,
    eyeR: initialPose.eyeR,
    mouth: initialPose.mouth,
    headTilt: initialPose.headTilt,
    headNod: initialPose.headNod,
    glowIntensity: initialPose.glowIntensity,
    squashX: 1,
    squashY: 1,
    eyeLX: 0,
    eyeLY: 0,
    eyeRX: 0,
    eyeRY: 0,
    eyeScaleL: 1,
    eyeScaleR: 1,
    mouthY: 0,
    screenFlash: 0,
  });

  // Morphs
  const morphsRef = useRef<{ eyeL: MorphFn; eyeR: MorphFn; mouth: MorphFn } | null>(null);
  const speakMorphRef = useRef<{ open: MorphFn } | null>({
    open: createMorph(initialPose.mouth, MOUTH_SPEAK_OPEN),
  });
  const blinkMorphRef = useRef<{ closeL: MorphFn; closeR: MorphFn; openL: MorphFn; openR: MorphFn } | null>({
    closeL: createMorph(initialPose.eyeL, EYE_BLINK),
    closeR: createMorph(initialPose.eyeR, EYE_BLINK),
    openL: createMorph(EYE_BLINK, initialPose.eyeL),
    openR: createMorph(EYE_BLINK, initialPose.eyeR),
  });

  const [, setTick] = useState(0);
  const emotionRef = useRef<RobotEmotion>(emotion);
  const prevEmotionRef = useRef<RobotEmotion>(emotion);
  const speakingRef = useRef(speaking);
  const energyRef = useRef(energy);
  const trackingRef = useRef(tracking);
  const pointerRef = useRef({ x: 0, y: 0 });
  const transitionTl = useRef<gsap.core.Timeline | null>(null);
  const blinkTimeout = useRef<gsap.core.Tween | null>(null);
  const anticTimeout = useRef<gsap.core.Tween | null>(null);
  const isBlinking = useRef(false);
  const speakPhase = useRef(0);
  const timeRef = useRef(0);
  const targetPoseRef = useRef<EmotionPose>(initialPose);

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
      })
      .to(s, {
        screenFlash: toPose.glowIntensity,
        duration: 0.08,
        ease: "power1.out",
      }, 0)
      .to(s, {
        screenFlash: 0,
        duration: 0.45,
        ease: "power2.out",
      }, 0.08);

  }, [emotion]);

  // ─── CUTE BLINK (quick squish) ─────────────────────────────────────────
  const scheduleBlink = useCallback(() => {
    blinkTimeout.current?.kill();
    if (emotionRef.current === "sleeping") return;

    const delay = randomBetween(1.4, 4.1);
    blinkTimeout.current = gsap.delayedCall(delay, () => {
      if (emotionRef.current === "sleeping" || isBlinking.current) return;
      if (!blinkMorphRef.current) return;

      isBlinking.current = true;
      const s = stateRef.current;
      const { closeL, closeR, openL, openR } = blinkMorphRef.current;
      const bp = { t: 0 };
      const wink = Math.random() < 0.18 && emotionRef.current !== "surprised";
      const doubleBlink = Math.random() < 0.16;
      const closeRight = wink ? (v: number) => openR(1 - v) : closeR;

      const tl = gsap.timeline({
        onComplete() { isBlinking.current = false; scheduleBlink(); }
      });

      tl
        // Quick shut
        .to(bp, {
          t: 1,
          duration: 0.045,
          ease: "power3.in",
          onUpdate() {
            s.eyeL = closeL(bp.t);
            s.eyeR = closeRight(bp.t);
            s.eyeScaleL = 1.08;
            s.eyeScaleR = wink ? 1 : 1.08;
          },
        })
        // Tiny hold
        .to({}, { duration: wink ? 0.08 : 0.025 })
        // Bouncy open
        .to(bp, {
          t: 0,
          duration: wink ? 0.22 : 0.16,
          ease: "elastic.out(1.2, 0.42)",
          onUpdate() {
            s.eyeL = openL(1 - bp.t);
            s.eyeR = openR(1 - bp.t);
            s.eyeScaleL = 1 + bp.t * 0.08;
            s.eyeScaleR = 1 + bp.t * 0.08;
          },
        });

      if (doubleBlink && !wink) {
        tl.to({}, { duration: 0.08 })
          .to(bp, {
            t: 1,
            duration: 0.04,
            ease: "power3.in",
            onUpdate() { s.eyeL = closeL(bp.t); s.eyeR = closeR(bp.t); },
          })
          .to(bp, {
            t: 0,
            duration: 0.14,
            ease: "back.out(3)",
            onUpdate() { s.eyeL = openL(1 - bp.t); s.eyeR = openR(1 - bp.t); },
          });
      }
    });
  }, []);

  useEffect(() => {
    scheduleBlink();
    return () => { blinkTimeout.current?.kill(); };
  }, [emotion, scheduleBlink]);

  // ─── SPEAKING (expressive bouncy mouth) ────────────────────────────────
  useEffect(() => {
    const onSpeak = () => {
      if (!speakingRef.current || !speakMorphRef.current) return;
      speakPhase.current += 0.08;
      const t = speakPhase.current;
      const wave = 0.38 + Math.sin(t * 4.6) * 0.36 + Math.sin(t * 9.2) * 0.18 + Math.sin(t * 14) * 0.06 + Math.random() * 0.06;
      const level = clamp(wave, 0, 1);
      const s = stateRef.current;
      s.mouth = speakMorphRef.current.open(level * 0.85);
      s.mouthY = Math.sin(t * 4.6) * 2.8 + Math.sin(t * 7.1) * 0.8;
      s.squashX = 1 + level * 0.035;
      s.squashY = 1 - level * 0.025;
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
      s.mouthY = lerp(s.mouthY, 0, 0.14);
      s.eyeScaleL = lerp(s.eyeScaleL, 1, 0.16);
      s.eyeScaleR = lerp(s.eyeScaleR, 1, 0.16);
      s.squashX = lerp(s.squashX, 1, 0.08);
      s.squashY = lerp(s.squashY, 1, 0.08);
    };
    gsap.ticker.add(onDecay);
    return () => gsap.ticker.remove(onDecay);
  }, []);

  // ─── POINTER TRACKING ──────────────────────────────────────────────────
  const scheduleAntic = useCallback(() => {
    anticTimeout.current?.kill();

    anticTimeout.current = gsap.delayedCall(randomBetween(3.0, 7.0), () => {
      if (speakingRef.current || emotionRef.current === "sleeping") {
        scheduleAntic();
        return;
      }

      const s = stateRef.current;
      const direction = Math.random() > 0.5 ? 1 : -1;
      const reaction = Math.random();
      const tl = gsap.timeline({
        onComplete() { scheduleAntic(); },
      });

      if (reaction < 0.28) {
        // Bounce squash — bigger and juicier
        tl.to(s, {
          squashX: 1.18,
          squashY: 0.82,
          eyeLX: -4 * direction,
          eyeRX: -4 * direction,
          duration: 0.09,
          ease: "power2.in",
        }).to(s, {
          squashX: 0.88,
          squashY: 1.16,
          headNod: targetPoseRef.current.headNod - 10,
          duration: 0.18,
          ease: "back.out(3.5)",
        }).to(s, {
          squashX: 1,
          squashY: 1,
          eyeLX: 0,
          eyeRX: 0,
          headNod: targetPoseRef.current.headNod,
          duration: 0.5,
          ease: "elastic.out(1.2, 0.35)",
        });
      } else if (reaction < 0.52) {
        // Look around — wider eye sweep
        tl.to(s, {
          eyeLX: 8 * direction,
          eyeRX: 8 * direction,
          mouthY: -3,
          headTilt: targetPoseRef.current.headTilt + 4 * direction,
          duration: 0.2,
          ease: "back.out(2.2)",
        }).to({}, { duration: randomBetween(0.3, 0.7) })
          .to(s, {
            eyeLX: 0,
            eyeRX: 0,
            mouthY: 0,
            headTilt: targetPoseRef.current.headTilt,
            duration: 0.42,
            ease: "elastic.out(1, 0.42)",
          });
      } else if (reaction < 0.76) {
        // Head tilt curiosity — bigger swing
        tl.to(s, {
          headTilt: targetPoseRef.current.headTilt + 10 * direction,
          screenFlash: 0.5,
          squashX: 0.92,
          squashY: 1.1,
          duration: 0.12,
          ease: "power2.out",
        }).to(s, {
          headTilt: targetPoseRef.current.headTilt - 4 * direction,
          screenFlash: 0,
          squashX: 1,
          squashY: 1,
          duration: 0.55,
          ease: "elastic.out(1.4, 0.32)",
        });
      } else {
        // Micro eye scale pulse — subtle "noticing something"
        tl.to(s, {
          eyeScaleL: 1.12,
          eyeScaleR: 1.12,
          duration: 0.08,
          ease: "power2.out",
        }).to(s, {
          eyeScaleL: 1,
          eyeScaleR: 1,
          duration: 0.35,
          ease: "elastic.out(1.2, 0.4)",
        });
      }
    });
  }, []);

  useEffect(() => {
    scheduleAntic();
    return () => { anticTimeout.current?.kill(); };
  }, [scheduleAntic]);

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

  // Organic noise — always visibly alive
  const noise: MotionNoise = sampleNoise(t, e * 0.8);

  // Alive floating bob — bigger, more visible, multi-layered
  const floatY = Math.sin(t * 1.3) * 6.5 + Math.sin(t * 2.0) * 3.0 + Math.sin(t * 3.1) * 1.2;
  const floatTilt = Math.sin(t * 0.85) * 1.5 + Math.sin(t * 1.6) * 0.6;
  const breathAmp = targetPoseRef.current.breathAmp ?? 1;

  // Speaking nod — bouncier, more energetic
  const speakNod = speakingRef.current ? Math.sin(t * 5.5) * 2.0 + Math.sin(t * 8.3) * 1.0 + Math.sin(t * 12) * 0.4 : 0;

  // Tracking offset
  const ptr = pointerRef.current;
  const trackX = (tracking ? ptr.x * 10 : 0) + noise.headX * 0.6;
  const trackY = (tracking ? ptr.y * 5 : 0);

  // Composite transform — bigger amplitudes for alive feeling
  const headX = trackX + noise.headX * 0.6;
  const headY = s.headNod + floatY * breathAmp * 0.65 + noise.headY * 0.6 + trackY + speakNod;
  const headTilt = s.headTilt + floatTilt + noise.headTilt * 0.7;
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
          {/* Warm glow for capsule eyes — crisp core with soft halo */}
          <filter id="rf-eyeGlow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="5" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          {/* Soft mochi glow for mouth blob */}
          <filter id="rf-mouthGlow" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="3.5" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          {/* Ambient face glow — OLED bloom */}
          <radialGradient id="rf-ambientGlow" cx="50%" cy="45%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity={0.04 + s.glowIntensity * 0.03} />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Dark premium background */}
        <rect width="400" height="300" rx="40" fill="#05090a" />
        <rect width="400" height="300" rx="40" fill="#ffffff" opacity={0.012 + s.screenFlash * 0.1} />
        <rect width="400" height="300" rx="40" fill="none" stroke="#ffffff" strokeOpacity="0.04" strokeWidth="1.5" />
        {/* Ambient OLED glow behind face */}
        <ellipse cx={200} cy={145} rx={160} ry={110} fill="url(#rf-ambientGlow)" />

        {/* ── Face group ──────────────────────────────────────────── */}
        <g transform={headTransform}>

          {/* ── LEFT EYE — solid white capsule ──────────────────────── */}
          <g transform={`translate(${ANCHORS.eyeL.x + s.eyeLX}, ${ANCHORS.eyeL.y + s.eyeLY}) scale(${s.eyeScaleL})`} filter="url(#rf-eyeGlow)">
            <path d={s.eyeL} fill="#ffffff" />
          </g>

          {/* ── RIGHT EYE — solid white capsule ─────────────────────── */}
          <g transform={`translate(${ANCHORS.eyeR.x + s.eyeRX}, ${ANCHORS.eyeR.y + s.eyeRY}) scale(${s.eyeScaleR})`} filter="url(#rf-eyeGlow)">
            <path d={s.eyeR} fill="#ffffff" />
          </g>

          {/* ── MOUTH — filled mochi blob ────────────────────────────── */}
          <g transform={`translate(${ANCHORS.mouth.x}, ${ANCHORS.mouth.y + s.mouthY})`} filter="url(#rf-mouthGlow)">
            <path
              d={s.mouth}
              fill="#ffffff"
              opacity={0.95}
            />
          </g>

          {/* ── Blush marks — soft mochi cheeks ───────────────────────── */}
          {(emotion === "happy" || emotion === "speaking" || emotion === "listening") && (
            <g opacity={emotion === "happy" ? 0.4 : 0.22}>
              <ellipse cx={ANCHORS.eyeL.x - 4} cy={ANCHORS.eyeL.y + 44} rx={13} ry={7} fill="#ff8ab5" />
              <ellipse cx={ANCHORS.eyeR.x + 4} cy={ANCHORS.eyeR.y + 44} rx={13} ry={7} fill="#ff8ab5" />
            </g>
          )}

          {/* ── Happy sparkles ✦ ──────────────────────────────────────── */}
          {emotion === "happy" && <HappySparkles time={t} />}

          {/* ── Sleeping suite — Zz, drool, sleep bubble ─────────────── */}
          {emotion === "sleeping" && <>
            <SleepingZz time={t} />
            <SleepingBubble time={t} />
            <SleepingDrool time={t} />
          </>}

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
  const s1 = Math.sin(time * 3) * 0.4 + 0.6;
  const s2 = Math.sin(time * 3 + 2) * 0.4 + 0.6;
  const s3 = Math.sin(time * 2.5 + 1) * 0.4 + 0.6;
  const s4 = Math.sin(time * 2.8 + 3) * 0.4 + 0.6;
  const y1 = Math.sin(time * 2) * 4;
  const y2 = Math.sin(time * 2.3 + 1) * 4;
  const y3 = Math.sin(time * 1.8 + 2) * 3;

  return (
    <g opacity={0.75}>
      <g transform={`translate(${ANCHORS.eyeR.x + 38}, ${ANCHORS.eyeL.y - 24 + y1}) scale(${s1})`}>
        <line x1="-6" y1="0" x2="6" y2="0" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
        <line x1="0" y1="-6" x2="0" y2="6" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
      </g>
      <g transform={`translate(${ANCHORS.eyeL.x - 36}, ${ANCHORS.eyeL.y - 14 + y2}) scale(${s2})`}>
        <line x1="-4.5" y1="0" x2="4.5" y2="0" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="0" y1="-4.5" x2="0" y2="4.5" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />
      </g>
      <g transform={`translate(${ANCHORS.eyeR.x + 22}, ${ANCHORS.mouth.y + 8 + y3}) scale(${s3})`}>
        <line x1="-3.5" y1="0" x2="3.5" y2="0" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" />
        <line x1="0" y1="-3.5" x2="0" y2="3.5" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" />
      </g>
      <g transform={`translate(${ANCHORS.eyeL.x - 20}, ${ANCHORS.mouth.y - 10}) scale(${s4})`}>
        <line x1="-3" y1="0" x2="3" y2="0" stroke="#ffffff" strokeWidth="1" strokeLinecap="round" />
        <line x1="0" y1="-3" x2="0" y2="3" stroke="#ffffff" strokeWidth="1" strokeLinecap="round" />
      </g>
    </g>
  );
}

function SleepingZz({ time }: { time: number }) {
  const cycle = (time * 0.45) % 3;
  const z1y = -cycle * 20;
  const z1o = Math.max(0, 1 - cycle * 0.35);
  const z2y = -((cycle + 1) % 3) * 20;
  const z2o = Math.max(0, 1 - ((cycle + 1) % 3) * 0.35);
  const z3y = -((cycle + 2) % 3) * 20;
  const z3o = Math.max(0, 1 - ((cycle + 2) % 3) * 0.35);
  const wobble = Math.sin(time * 1.3) * 3.5;
  const wobble2 = Math.sin(time * 1.7 + 1) * 2.5;
  const drift = Math.sin(time * 0.6) * 4;

  return (
    <g transform={`translate(${ANCHORS.eyeR.x + 32 + drift}, ${ANCHORS.eyeR.y - 20})`}>
      <text x={wobble}            y={z1y}      fill="#ffffff" opacity={z1o * 0.8}  fontSize="20" fontWeight="bold" fontFamily="sans-serif" style={{ filter: "url(#rf-eyeGlow)" }}>Z</text>
      <text x={14 + wobble2}      y={z2y - 6}  fill="#ffffff" opacity={z2o * 0.6}  fontSize="15" fontWeight="bold" fontFamily="sans-serif">z</text>
      <text x={24 + wobble * 0.7} y={z3y - 12} fill="#ffffff" opacity={z3o * 0.4}  fontSize="11" fontWeight="bold" fontFamily="sans-serif">z</text>
    </g>
  );
}

function SleepingBubble({ time }: { time: number }) {
  const breathCycle = Math.sin(time * 0.75);
  const scale = 0.45 + breathCycle * 0.5 + Math.sin(time * 1.5) * 0.1;
  const clampedScale = Math.max(0.2, scale);
  const wobbleX = Math.sin(time * 1.4) * 3;
  const wobbleY = Math.cos(time * 1.1) * 2.5;
  const squashX = 1 + Math.sin(time * 2.2) * 0.08;
  const squashY = 1 - Math.sin(time * 2.2) * 0.06;
  const opacity = 0.3 + clampedScale * 0.5;

  return (
    <g transform={`translate(${ANCHORS.mouth.x + 20 + wobbleX}, ${ANCHORS.mouth.y - 8 + wobbleY}) scale(${clampedScale * squashX}, ${clampedScale * squashY})`}>
      <circle cx={0} cy={0} r={16} fill="none" stroke="#ffffff" strokeWidth={2.2} opacity={opacity} />
      <ellipse cx={-4} cy={-4.5} rx={4} ry={3} fill="#ffffff" opacity={opacity * 0.45} />
    </g>
  );
}

function SleepingDrool({ time }: { time: number }) {
  const wobbleX = Math.sin(time * 2.1) * 2;
  const stretch = 1 + Math.sin(time * 1.6) * 0.22 + Math.sin(time * 3.2) * 0.1;
  const drip = Math.abs(Math.sin(time * 0.6)) * 4;
  const sway = Math.sin(time * 0.9) * 1.5;
  const opacity = 0.6 + Math.sin(time * 1.2) * 0.15;

  return (
    <g transform={`translate(${ANCHORS.mouth.x + 6 + wobbleX + sway}, ${ANCHORS.mouth.y + 12 + drip})`} opacity={opacity}>
      <ellipse cx={0} cy={-4} rx={3} ry={2} fill="#ffffff" opacity={0.6} />
      <ellipse cx={0} cy={0} rx={4} ry={6 * stretch} fill="#ffffff" />
      <ellipse cx={0} cy={6 * stretch} rx={4.5} ry={4} fill="#ffffff" opacity={0.85} />
    </g>
  );
}

function SurprisedBurst({ time }: { time: number }) {
  const pulse = 0.7 + Math.sin(time * 6) * 0.3;
  const expand = 1 + Math.sin(time * 8) * 0.08;

  return (
    <g opacity={pulse * 0.6} transform={`scale(${expand})`} style={{ transformOrigin: "200px 100px" }}>
      <line x1={ANCHORS.eyeL.x - 12} y1={ANCHORS.eyeL.y - 52} x2={ANCHORS.eyeL.x - 20} y2={ANCHORS.eyeL.y - 66} stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
      <line x1={200} y1={ANCHORS.eyeL.y - 58} x2={200} y2={ANCHORS.eyeL.y - 72} stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
      <line x1={ANCHORS.eyeR.x + 12} y1={ANCHORS.eyeR.y - 52} x2={ANCHORS.eyeR.x + 20} y2={ANCHORS.eyeR.y - 66} stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
      <line x1={ANCHORS.eyeL.x + 10} y1={ANCHORS.eyeL.y - 48} x2={ANCHORS.eyeL.x + 6} y2={ANCHORS.eyeL.y - 60} stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />
      <line x1={ANCHORS.eyeR.x - 10} y1={ANCHORS.eyeR.y - 48} x2={ANCHORS.eyeR.x - 6} y2={ANCHORS.eyeR.y - 60} stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />
    </g>
  );
}

function ProcessingDots({ time }: { time: number }) {
  const y1 = Math.sin(time * 5) * 6;
  const y2 = Math.sin(time * 5 + 1.3) * 6;
  const y3 = Math.sin(time * 5 + 2.6) * 6;
  const scanX = Math.sin(time * 2.5) * 8;

  return (
    <g transform={`translate(${ANCHORS.mouth.x + scanX}, ${ANCHORS.mouth.y + 24})`}>
      <circle cx={-16} cy={y1} r="4" fill="#ffffff" opacity={0.45 + Math.sin(time * 5) * 0.35} />
      <circle cx={0}   cy={y2} r="4" fill="#ffffff" opacity={0.45 + Math.sin(time * 5 + 1.3) * 0.35} />
      <circle cx={16}  cy={y3} r="4" fill="#ffffff" opacity={0.45 + Math.sin(time * 5 + 2.6) * 0.35} />
    </g>
  );
}

