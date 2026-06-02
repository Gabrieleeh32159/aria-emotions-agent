import type { EmotionConfig, EmotionKey } from "./types";
import { EMOTION_KEYS } from "./types";

/**
 * The six emotional states of the field. Values ported 1:1 from the original
 * prototype (`emotion-agent.html`). Colors and physics only — no copy.
 */
export const EMOTIONS: Record<EmotionKey, EmotionConfig> = {
  neutral: {
    key: "neutral",
    rgb: [150, 162, 182],
    len: 1.0,
    lenVar: 0.12,
    speed: 0.55,
    turb: 0.15,
    spin: 0.05,
    spark: 0.18,
    ring: 0.3,
    intensity: 28,
  },
  happy: {
    key: "happy",
    rgb: [42, 235, 170],
    len: 1.45,
    lenVar: 0.26,
    speed: 1.15,
    turb: 0.32,
    spin: 0.13,
    spark: 0.7,
    ring: 0.6,
    intensity: 62,
  },
  angry: {
    key: "angry",
    rgb: [255, 68, 52],
    len: 1.95,
    lenVar: 0.58,
    speed: 3.0,
    turb: 1.0,
    spin: 0.24,
    spark: 1.6,
    ring: 1.4,
    intensity: 96,
  },
  curious: {
    key: "curious",
    rgb: [56, 214, 248],
    len: 1.4,
    lenVar: 0.38,
    speed: 2.0,
    turb: 0.52,
    spin: 0.19,
    spark: 0.7,
    ring: 0.6,
    intensity: 66,
  },
  sad: {
    key: "sad",
    rgb: [110, 126, 248],
    len: 0.55,
    lenVar: 0.1,
    speed: 0.3,
    turb: 0.1,
    spin: 0.025,
    spark: 0.06,
    ring: 0.1,
    intensity: 16,
  },
  excited: {
    key: "excited",
    rgb: [204, 104, 255],
    len: 1.85,
    lenVar: 0.52,
    speed: 2.5,
    turb: 0.62,
    spin: 0.3,
    spark: 1.7,
    ring: 1.2,
    intensity: 92,
  },
};

export const DEFAULT_EMOTION: EmotionKey = "neutral";

export const ORDERED_EMOTIONS: EmotionConfig[] = EMOTION_KEYS.map(
  (key) => EMOTIONS[key],
);
