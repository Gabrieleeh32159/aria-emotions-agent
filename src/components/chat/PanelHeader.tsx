"use client";

import { useTranslations } from "next-intl";
import { useEmotion } from "@/context/EmotionContext";

/** Panel header: pulse dot, name, current emotion label, and intensity bar. */
export function PanelHeader() {
  const t = useTranslations("panel");
  const te = useTranslations("emotions");
  const { activeEmotion, activeConfig } = useEmotion();

  return (
    <div className="flex items-center gap-[11px] border-b border-white/[0.06] px-[18px] pt-4 pb-[14px]">
      <span className="pulse-dot h-[10px] w-[10px] rounded-full" />
      <div className="flex-1">
        <div className="font-mono text-[13px] tracking-[3px]">{t("name")}</div>
        <div className="emo-text mt-[2px] font-mono text-[10px] tracking-[2px] uppercase">
          {te(activeEmotion)}
        </div>
      </div>
      <div className="intensity-track h-1 w-[54px] overflow-hidden rounded-[3px]">
        <div
          className="intensity-fill h-full rounded-[3px]"
          style={{ width: `${activeConfig.intensity}%` }}
        />
      </div>
    </div>
  );
}
