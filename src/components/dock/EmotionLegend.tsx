"use client";

import type { CSSProperties } from "react";
import { useTranslations } from "next-intl";
import { useEmotion } from "@/context/EmotionContext";
import { ORDERED_EMOTIONS } from "@/lib/emotion/emotions";

/**
 * Read-only emotional spectrum. This is NOT a control — the user cannot set
 * Aria's mood. It only reflects and highlights whatever state the agent has
 * chosen for itself (via a `set_emotion` tool call).
 */
export function EmotionLegend() {
  const te = useTranslations("emotions");
  const tl = useTranslations("legend");
  const { activeEmotion } = useEmotion();

  return (
    <div className="absolute bottom-[20px] left-1/2 z-[5] flex max-w-[96vw] -translate-x-1/2 flex-col items-center gap-2 sm:bottom-[26px] sm:max-w-[92vw]">
      <span className="font-mono text-[9px] tracking-[2px] text-white/30 uppercase">
        {tl("subtitle")}
      </span>
      <div
        role="group"
        aria-label={tl("title")}
        className="flex flex-nowrap justify-center gap-[6px] rounded-full border border-white/[0.08] bg-[rgba(8,11,20,0.55)] p-[6px] backdrop-blur-[10px] sm:flex-wrap sm:gap-[9px] sm:p-2"
      >
        {ORDERED_EMOTIONS.map((cfg) => {
          const active = cfg.key === activeEmotion;
          return (
            <div
              key={cfg.key}
              data-active={active}
              aria-current={active ? "true" : undefined}
              className="legend-chip flex items-center gap-0 rounded-full px-[9px] py-[9px] text-[11px] tracking-[1.5px] uppercase sm:gap-[7px] sm:px-[15px] sm:py-2"
            >
              <span
                className="legend-dot h-[6px] w-[6px] shrink-0 rounded-full"
                style={
                  {
                    "--chip-rgb": `rgb(${cfg.rgb.join(",")})`,
                  } as CSSProperties
                }
              />
              <span className="hidden sm:inline">{te(cfg.key)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
