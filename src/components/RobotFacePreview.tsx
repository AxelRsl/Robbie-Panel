"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";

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

type RobotFacePreviewProps = {
  emotion: string;
  energy: number;
  speaking: boolean;
  tracking: boolean;
  onEmotionChange?: (emotion: RobotEmotion) => void;
  onSpeakingChange?: (speaking: boolean) => void;
  onTrackingChange?: (tracking: boolean) => void;
};

const EMOTIONS: RobotEmotion[] = [
  "idle",
  "happy",
  "sad",
  "thinking",
  "listening",
  "speaking",
  "processing",
  "sleeping",
  "surprised",
];

const EMOTION_LABELS: Record<RobotEmotion, string> = {
  idle: "Idle",
  happy: "Happy",
  sad: "Sad",
  thinking: "Thinking",
  listening: "Listening",
  speaking: "Speaking",
  processing: "Processing",
  sleeping: "Sleeping",
  surprised: "Surprised",
};

function normalizeEmotion(emotion: string): RobotEmotion {
  return EMOTIONS.includes(emotion as RobotEmotion) ? (emotion as RobotEmotion) : "idle";
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function mouthPath(emotion: RobotEmotion, talk: number) {
  if (emotion === "sleeping") return "M 142 154 Q 180 158 218 154";
  if (emotion === "sad") return "M 138 164 Q 180 128 222 164";
  if (emotion === "thinking") return "M 142 154 Q 176 169 218 148";
  if (emotion === "listening") return "M 144 153 Q 180 164 216 153";
  if (emotion === "processing") return "M 144 154 Q 180 157 216 154";
  if (emotion === "surprised") return "";

  const lift = emotion === "happy" ? 28 : emotion === "speaking" ? 18 : 12;
  const y = 150 - talk * 3;
  return `M 136 ${y} Q 180 ${y + lift + talk * 8} 224 ${y}`;
}

export function RobotFacePreview({
  emotion,
  energy,
  speaking,
  tracking,
  onEmotionChange,
  onSpeakingChange,
  onTrackingChange,
}: RobotFacePreviewProps) {
  const faceRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<SVGGElement>(null);
  const eyesRef = useRef<SVGGElement>(null);
  const leftEyeRef = useRef<SVGRectElement>(null);
  const rightEyeRef = useRef<SVGRectElement>(null);
  const leftBrowRef = useRef<SVGRectElement>(null);
  const rightBrowRef = useRef<SVGRectElement>(null);
  const mouthRef = useRef<SVGGElement>(null);
  const ambientGlowRef = useRef<SVGEllipseElement>(null);
  const processingDotsRef = useRef<SVGGElement>(null);
  const blinkCallRef = useRef<gsap.core.Tween | null>(null);
  const driftTweenRef = useRef<gsap.core.Tween | null>(null);
  const energyRef = useRef(energy);
  const speakingRef = useRef(speaking);
  const emotionRef = useRef<RobotEmotion>("idle");
  const [pointer, setPointer] = useState({ x: 0, y: 0 });
  const [talk, setTalk] = useState(0);

  const activeEmotion = normalizeEmotion(emotion);
  const safeEnergy = clamp(energy, 0, 1);

  energyRef.current = safeEnergy;
  speakingRef.current = speaking || activeEmotion === "speaking";
  emotionRef.current = activeEmotion;

  const shape = useMemo(() => {
    const sleeping = activeEmotion === "sleeping";
    const surprised = activeEmotion === "surprised";
    const sad = activeEmotion === "sad";
    const thinking = activeEmotion === "thinking";

    return {
      eyeWidth: surprised ? 52 : thinking ? 38 : 46,
      eyeHeight: sleeping ? 7 : surprised ? 76 : sad ? 46 : 64,
      eyeY: sleeping ? 104 : surprised ? 88 : sad ? 100 : 92,
      eyeRadius: surprised ? 23 : 20,
      browY: surprised ? 72 : sad ? 82 : thinking ? 74 : 78,
      browTilt: surprised ? 10 : sad ? -8 : thinking ? 14 : activeEmotion === "happy" ? -4 : 0,
      glow: activeEmotion === "happy" || activeEmotion === "surprised" ? 1 : 0.65,
    };
  }, [activeEmotion]);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.set([leftEyeRef.current, rightEyeRef.current], {
        transformOrigin: "50% 50%",
        svgOrigin: "118 124",
      });
      gsap.set(rightEyeRef.current, { svgOrigin: "242 124" });
      gsap.set(headRef.current, { transformOrigin: "180px 120px" });
      gsap.set(mouthRef.current, { transformOrigin: "180px 154px" });

      gsap.timeline({ repeat: -1, yoyo: true })
        .to(headRef.current, {
          y: -3,
          scale: 1.015,
          duration: 1.8,
          ease: "sine.inOut",
        })
        .to(headRef.current, {
          y: 2,
          scale: 0.995,
          duration: 1.8,
          ease: "sine.inOut",
        });

      gsap.timeline({ repeat: -1, yoyo: true })
        .to(ambientGlowRef.current, {
          scale: 1.08,
          opacity: 0.72,
          duration: 1.7,
          ease: "sine.inOut",
        });
    }, faceRef);

    return () => ctx.revert();
  }, []);

  useEffect(() => {
    const updateTalk = () => {
      const time = gsap.ticker.time * 1000;
      const isTalking = speakingRef.current;
      const value = isTalking
        ? 0.5 + Math.sin(time / 82) * 0.34 + Math.sin(time / 147) * 0.18 + Math.random() * 0.08
        : 0;
      setTalk((prev) => prev + (clamp(value, 0, 1) - prev) * (isTalking ? 0.55 : 0.18));
    };

    gsap.ticker.add(updateTalk);
    return () => gsap.ticker.remove(updateTalk);
  }, []);

  useEffect(() => {
    const scheduleBlink = () => {
      blinkCallRef.current?.kill();
      if (emotionRef.current === "sleeping") return;

      blinkCallRef.current = gsap.delayedCall(0.9 + Math.random() * 3.2, () => {
        if (emotionRef.current !== "sleeping") {
          gsap.timeline()
            .to([leftEyeRef.current, rightEyeRef.current], {
              scaleY: 0.08,
              duration: 0.055,
              ease: "power2.in",
            })
            .to([leftEyeRef.current, rightEyeRef.current], {
              scaleY: 1,
              duration: 0.12,
              ease: "back.out(4)",
            });
        }
        scheduleBlink();
      });
    };

    scheduleBlink();
    return () => {
      blinkCallRef.current?.kill();
    };
  }, [activeEmotion]);

  useEffect(() => {
    if (activeEmotion === "sleeping") {
      gsap.to([leftEyeRef.current, rightEyeRef.current], {
        scaleY: 0.12,
        duration: 0.38,
        ease: "power3.out",
      });
      return;
    }

    gsap.timeline()
      .fromTo(mouthRef.current, { scaleX: 0.86, scaleY: 0.72 }, { scaleX: 1, scaleY: 1, duration: 0.45, ease: "elastic.out(1, 0.55)" }, 0)
      .to([leftEyeRef.current, rightEyeRef.current], { scaleY: 1, duration: 0.28, ease: "back.out(2.8)" }, 0)
      .fromTo(
        [leftBrowRef.current, rightBrowRef.current],
        { y: -4, opacity: 0.28 },
        { y: 0, opacity: activeEmotion === "idle" ? 0.34 : 0.82, duration: 0.36, ease: "power3.out" },
        0
      );
  }, [activeEmotion]);

  useEffect(() => {
    const targetX = tracking ? pointer.x * 10 : 0;
    const targetY = tracking ? pointer.y * 7 : 0;

    if (tracking) {
      driftTweenRef.current?.kill();
      gsap.to(eyesRef.current, {
        x: targetX,
        y: targetY,
        duration: 0.35,
        ease: "power3.out",
      });
      return;
    }

    if (!driftTweenRef.current?.isActive()) {
      driftTweenRef.current = gsap.to(eyesRef.current, {
        x: () => gsap.utils.random(-5, 5) * energyRef.current,
        y: () => gsap.utils.random(-2, 3) * energyRef.current,
        duration: 1.7,
        repeat: -1,
        repeatRefresh: true,
        yoyo: true,
        ease: "sine.inOut",
      });
    }
  }, [pointer, tracking]);

  useEffect(() => {
    if (!processingDotsRef.current) return;
    if (activeEmotion !== "processing") return;

    const dots = processingDotsRef.current.querySelectorAll("circle");
    const tween = gsap.to(dots, {
      y: -7,
      opacity: 1,
      duration: 0.36,
      stagger: 0.13,
      repeat: -1,
      yoyo: true,
      ease: "sine.inOut",
    });

    return () => {
      tween.kill();
    };
  }, [activeEmotion]);

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    setPointer({
      x: clamp((event.clientX - rect.left) / rect.width - 0.5, -0.5, 0.5) * 2,
      y: clamp((event.clientY - rect.top) / rect.height - 0.5, -0.5, 0.5) * 2,
    });
  };

  const mouth = mouthPath(activeEmotion, talk);
  const mouthStroke = activeEmotion === "sad" ? 7 : 8 + talk * 4;
  const glowOpacity = 0.18 + shape.glow * 0.18 + safeEnergy * 0.16;
  const browLeftTilt = shape.browTilt;
  const browRightTilt = activeEmotion === "thinking" ? -shape.browTilt : -shape.browTilt;

  return (
    <section className="robot-face-stage rounded-xl overflow-hidden">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-stretch">
        <div
          ref={faceRef}
          className="robot-face-screen"
          onPointerMove={handlePointerMove}
          onPointerLeave={() => setPointer({ x: 0, y: 0 })}
        >
          <svg className="robot-face-svg" viewBox="0 0 360 240" role="img" aria-label="Preview de cara animada de ROBBIE">
            <defs>
              <filter id="eyeGlow" x="-60%" y="-60%" width="220%" height="220%">
                <feGaussianBlur stdDeviation="5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <radialGradient id="screenLight" cx="50%" cy="52%" r="58%">
                <stop offset="0%" stopColor="#13343b" stopOpacity="0.72" />
                <stop offset="55%" stopColor="#061214" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#020506" stopOpacity="1" />
              </radialGradient>
            </defs>

            <rect id="background" width="360" height="240" rx="34" fill="url(#screenLight)" />
            <ellipse ref={ambientGlowRef} id="ambientGlow" cx="180" cy="122" rx="148" ry="82" fill="#61f3ff" opacity={glowOpacity} />

            <g ref={headRef} id="head">
              <g id="eyebrows" opacity={activeEmotion === "idle" ? 0.34 : 0.82}>
                <rect
                  ref={leftBrowRef}
                  x="95"
                  y={shape.browY}
                  width="58"
                  height="8"
                  rx="4"
                  fill="#dffcff"
                  transform={`rotate(${browLeftTilt} 124 ${shape.browY + 4})`}
                />
                <rect
                  ref={rightBrowRef}
                  x="207"
                  y={shape.browY}
                  width="58"
                  height="8"
                  rx="4"
                  fill="#dffcff"
                  transform={`rotate(${browRightTilt} 236 ${shape.browY + 4})`}
                />
              </g>

              <g ref={eyesRef} id="eyes" filter="url(#eyeGlow)">
                <rect
                  ref={leftEyeRef}
                  id="leftEye"
                  x={118 - shape.eyeWidth / 2}
                  y={shape.eyeY}
                  width={shape.eyeWidth}
                  height={shape.eyeHeight}
                  rx={shape.eyeRadius}
                  fill="#e9feff"
                  style={{ transformOrigin: `118px ${shape.eyeY + shape.eyeHeight / 2}px` }}
                />
                <rect
                  ref={rightEyeRef}
                  id="rightEye"
                  x={242 - shape.eyeWidth / 2}
                  y={shape.eyeY}
                  width={shape.eyeWidth}
                  height={shape.eyeHeight}
                  rx={shape.eyeRadius}
                  fill="#e9feff"
                  style={{ transformOrigin: `242px ${shape.eyeY + shape.eyeHeight / 2}px` }}
                />
                {activeEmotion !== "sleeping" && (
                  <>
                    <ellipse cx={128} cy={shape.eyeY + 17} rx="6" ry="10" fill="#ffffff" opacity="0.55" />
                    <ellipse cx={252} cy={shape.eyeY + 17} rx="6" ry="10" fill="#ffffff" opacity="0.55" />
                  </>
                )}
              </g>

              <g ref={mouthRef} id="mouth" filter="url(#eyeGlow)">
                {activeEmotion === "surprised" ? (
                  <ellipse
                    cx="180"
                    cy="154"
                    rx={18 + talk * 6}
                    ry={24 + talk * 10}
                    fill="none"
                    stroke="#e9feff"
                    strokeWidth="8"
                  />
                ) : (
                  <path d={mouth} fill="none" stroke="#e9feff" strokeWidth={mouthStroke} strokeLinecap="round" />
                )}
              </g>

              {activeEmotion === "processing" && (
                <g ref={processingDotsRef} id="lights" className="robot-face-processing">
                  <circle cx="151" cy="181" r="4" fill="#61f3ff" opacity="0.35" />
                  <circle cx="180" cy="184" r="4" fill="#61f3ff" opacity="0.35" />
                  <circle cx="209" cy="181" r="4" fill="#61f3ff" opacity="0.35" />
                </g>
              )}
            </g>
          </svg>
        </div>

        <div className="robot-face-controls">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Emotion engine</p>
            <h2 className="mt-1 text-lg font-heading font-bold text-slate-900 dark:text-slate-100">
              Preview procedural
            </h2>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {EMOTIONS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => onEmotionChange?.(item)}
                className={`robot-emotion-button ${activeEmotion === item ? "robot-emotion-button-active" : ""}`}
              >
                {EMOTION_LABELS[item]}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onSpeakingChange?.(!speaking)}
              className={`robot-toggle-button ${speaking ? "robot-toggle-button-active" : ""}`}
            >
              Speaking
            </button>
            <button
              type="button"
              onClick={() => onTrackingChange?.(!tracking)}
              className={`robot-toggle-button ${tracking ? "robot-toggle-button-active" : ""}`}
            >
              Tracking
            </button>
          </div>

          <div className="robot-face-state">
            <span>emotion: {activeEmotion}</span>
            <span>energy: {safeEnergy.toFixed(2)}</span>
            <span>voice: {(talk * 100).toFixed(0)}%</span>
          </div>
        </div>
      </div>
    </section>
  );
}
