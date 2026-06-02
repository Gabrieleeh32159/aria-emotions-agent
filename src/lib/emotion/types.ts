export const EMOTION_KEYS = [
  "neutral",
  "happy",
  "angry",
  "curious",
  "sad",
  "excited",
] as const;

export type EmotionKey = (typeof EMOTION_KEYS)[number];

/**
 * Physics + color for a single emotional state of the field.
 * Intentionally text-free — all human-readable copy lives in i18n messages.
 */
export interface EmotionConfig {
  key: EmotionKey;
  /** Core color as an [r, g, b] triple (0–255). */
  rgb: [number, number, number];
  /** Base filament length multiplier. */
  len: number;
  /** Per-filament length variance. */
  lenVar: number;
  /** Animation speed multiplier. */
  speed: number;
  /** Turbulence / curl amount. */
  turb: number;
  /** Rotation speed of the whole field. */
  spin: number;
  /** Spark emission rate. */
  spark: number;
  /** Expanding-ring emission rate. */
  ring: number;
  /** Intensity bar fill, 0–100. */
  intensity: number;
}

export function isEmotionKey(value: string): value is EmotionKey {
  return (EMOTION_KEYS as readonly string[]).includes(value);
}
