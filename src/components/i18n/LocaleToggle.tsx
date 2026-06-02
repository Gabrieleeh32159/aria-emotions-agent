"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { setLocale } from "@/i18n/actions";
import { LOCALES, type Locale } from "@/i18n/locale";

/** ES / EN switch. Persists the locale in a cookie and refreshes in place. */
export function LocaleToggle() {
  const activeLocale = useLocale();
  const t = useTranslations("locale");
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const change = (locale: Locale) => {
    if (locale === activeLocale) return;
    startTransition(async () => {
      await setLocale(locale);
      router.refresh();
    });
  };

  return (
    <div
      className="absolute top-[16px] right-[16px] z-[6] flex items-center gap-1 rounded-full border border-white/[0.08] bg-[rgba(8,11,20,0.55)] px-2 py-1 backdrop-blur-[10px] sm:top-[20px] sm:right-auto sm:left-1/2 sm:-translate-x-1/2"
      aria-label={t("label")}
    >
      {LOCALES.map((locale) => (
        <button
          key={locale}
          type="button"
          onClick={() => change(locale)}
          disabled={pending || locale === activeLocale}
          data-active={locale === activeLocale}
          aria-pressed={locale === activeLocale}
          className="locale-btn cursor-pointer rounded-full px-[10px] py-1 text-[11px] tracking-[2px] disabled:cursor-default"
        >
          {t(locale)}
        </button>
      ))}
    </div>
  );
}
