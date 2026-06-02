"use client";

import { useEmotionField } from "@/hooks/useEmotionField";

/** The full-screen canvas that renders Aria's emotion field. */
export function EmotionField() {
  const canvasRef = useEmotionField();
  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="absolute inset-0 block h-full w-full"
    />
  );
}
