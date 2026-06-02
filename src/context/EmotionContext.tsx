"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { DEFAULT_EMOTION, EMOTIONS } from "@/lib/emotion/emotions";
import type { EmotionFieldEngine } from "@/lib/emotion/field-engine";
import type { EmotionConfig, EmotionKey } from "@/lib/emotion/types";

interface SetEmotionOptions {
  /** Trigger the burst/ring choreography for this change. */
  fire?: boolean;
}

interface EmotionContextValue {
  activeEmotion: EmotionKey;
  activeConfig: EmotionConfig;
  setEmotion: (key: EmotionKey, options?: SetEmotionOptions) => void;
  /** Called by the canvas component to hand its engine to the provider. */
  registerEngine: (engine: EmotionFieldEngine | null) => void;
  getFps: () => number;
}

const EmotionContext = createContext<EmotionContextValue | null>(null);

/** Write the emotion color onto the document root so all glows/borders react. */
function applyEmotionVars(rgb: [number, number, number]): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement.style;
  root.setProperty("--er", String(rgb[0]));
  root.setProperty("--eg", String(rgb[1]));
  root.setProperty("--eb", String(rgb[2]));
}

export function EmotionProvider({ children }: { children: ReactNode }) {
  const [activeEmotion, setActiveEmotion] =
    useState<EmotionKey>(DEFAULT_EMOTION);
  const engineRef = useRef<EmotionFieldEngine | null>(null);

  const setEmotion = useCallback(
    (key: EmotionKey, options?: SetEmotionOptions) => {
      const config = EMOTIONS[key];
      setActiveEmotion(key);
      applyEmotionVars(config.rgb);
      const engine = engineRef.current;
      if (engine) {
        engine.setTarget(config);
        if (options?.fire) engine.fireEvent(key);
      }
    },
    [],
  );

  const registerEngine = useCallback(
    (engine: EmotionFieldEngine | null) => {
      engineRef.current = engine;
      if (engine) {
        // Sync a freshly-mounted engine to the current state.
        engine.setTarget(EMOTIONS[activeEmotion]);
      }
    },
    [activeEmotion],
  );

  const getFps = useCallback(() => engineRef.current?.getFps() ?? 0, []);

  const value = useMemo<EmotionContextValue>(
    () => ({
      activeEmotion,
      activeConfig: EMOTIONS[activeEmotion],
      setEmotion,
      registerEngine,
      getFps,
    }),
    [activeEmotion, setEmotion, registerEngine, getFps],
  );

  return (
    <EmotionContext.Provider value={value}>{children}</EmotionContext.Provider>
  );
}

export function useEmotion(): EmotionContextValue {
  const ctx = useContext(EmotionContext);
  if (!ctx) {
    throw new Error("useEmotion must be used within an EmotionProvider");
  }
  return ctx;
}
