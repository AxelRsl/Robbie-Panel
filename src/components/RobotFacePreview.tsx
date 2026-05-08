"use client";

import { useState } from "react";
import {
  RobotFace,
  EMOTIONS,
  EMOTION_LABELS,
  type RobotEmotion,
  type RobotFacePreviewProps,
} from "./RobotFace";

export type { RobotEmotion } from "./RobotFace";

function normalizeEmotion(emotion: string): RobotEmotion {
  return EMOTIONS.includes(emotion as RobotEmotion) ? (emotion as RobotEmotion) : "idle";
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
  const activeEmotion = normalizeEmotion(emotion);
  const safeEnergy = Math.min(1, Math.max(0, energy));
  const [debugTalk] = useState(0);

  return (
    <section className="robot-face-stage rounded-xl overflow-hidden">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-stretch">
        <div className="robot-face-screen">
          <RobotFace
            emotion={activeEmotion}
            energy={safeEnergy}
            speaking={speaking || activeEmotion === "speaking"}
            tracking={tracking}
          />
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
            <span>voice: {(debugTalk * 100).toFixed(0)}%</span>
          </div>
        </div>
      </div>
    </section>
  );
}
