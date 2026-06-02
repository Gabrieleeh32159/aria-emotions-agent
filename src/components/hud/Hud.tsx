"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useEmotion } from "@/context/EmotionContext";

/** The four corner readouts framing the field. Purely decorative (aria-hidden). */
export function Hud() {
  const t = useTranslations("hud");
  const te = useTranslations("emotions");
  const { activeEmotion, getFps } = useEmotion();
  const [fps, setFps] = useState(60);

  useEffect(() => {
    const id = setInterval(() => setFps(getFps()), 500);
    return () => clearInterval(id);
  }, [getFps]);

  return (
    <div aria-hidden>
      <div className="hud top-[22px] left-[26px]">
        {t("agent")}
        <br />
        <span className="dim">{t("version")}</span>
      </div>
      <div className="hud top-[22px] right-[26px] hidden text-right sm:block">
        {t("coreStatus")}
        <br />
        <span className="dim">{te(activeEmotion).toUpperCase()}</span>
      </div>
      <div className="hud bottom-[22px] left-[26px] hidden sm:block">
        <span className="dim">{t("filaments")}</span> 200
        <br />
        <span className="dim">{t("render")}</span> {fps} {t("fps")}
      </div>
      <div className="hud right-[26px] bottom-[22px] hidden text-right sm:block">
        {t("mode")}
        <br />
        <span className="dim">{t("immersive")}</span>
      </div>
    </div>
  );
}
