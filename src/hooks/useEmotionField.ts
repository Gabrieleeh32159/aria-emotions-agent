"use client";

import { useEffect, useRef } from "react";
import { useEmotion } from "@/context/EmotionContext";
import { EmotionFieldEngine } from "@/lib/emotion/field-engine";

/**
 * Owns the canvas engine lifecycle: instantiation, resize, reduced-motion
 * preference, and start/stop. Registers the engine with the emotion context so
 * agent-driven emotion changes can drive it.
 */
export function useEmotionField() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { registerEngine } = useEmotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new EmotionFieldEngine(canvas);
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    engine.setReducedMotion(motionQuery.matches);

    engine.resize();
    registerEngine(engine);
    engine.start();

    const handleResize = () => engine.resize();
    const handleMotionChange = (event: MediaQueryListEvent) =>
      engine.setReducedMotion(event.matches);

    window.addEventListener("resize", handleResize);
    motionQuery.addEventListener("change", handleMotionChange);

    return () => {
      window.removeEventListener("resize", handleResize);
      motionQuery.removeEventListener("change", handleMotionChange);
      engine.stop();
      registerEngine(null);
    };
  }, [registerEngine]);

  return canvasRef;
}
