"use client";

import { useTranslations } from "next-intl";
import { ChatPanel } from "@/components/chat/ChatPanel";
import { EmotionLegend } from "@/components/dock/EmotionLegend";
import { EmotionField } from "@/components/emotion-field/EmotionField";
import { Hud } from "@/components/hud/Hud";
import { LocaleToggle } from "@/components/i18n/LocaleToggle";
import { Grain } from "@/components/overlays/Grain";
import { Vignette } from "@/components/overlays/Vignette";
import { EmotionProvider } from "@/context/EmotionContext";

function Hint() {
  const t = useTranslations();
  return (
    <div
      className="pointer-events-none absolute top-1/2 left-1/2 z-[5] hidden text-center font-mono text-[10px] tracking-[2px] text-white/30 uppercase sm:block"
      style={{
        transform: "translate(-50%, calc(clamp(190px, 29vh, 300px) + 28px))",
      }}
    >
      {t("hint")}
    </div>
  );
}

export function AriaExperience() {
  return (
    <EmotionProvider>
      <div className="fixed inset-0">
        <EmotionField />
        <Hud />
        <LocaleToggle />
        <ChatPanel />
        <Hint />
        <EmotionLegend />
        <Vignette />
        <Grain />
      </div>
    </EmotionProvider>
  );
}
