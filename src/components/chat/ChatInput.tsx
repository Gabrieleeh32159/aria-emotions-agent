"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

interface ChatInputProps {
  onSend: (text: string) => void;
  disabled?: boolean;
}

export function ChatInput({ onSend, disabled }: ChatInputProps) {
  const t = useTranslations("panel");
  const [value, setValue] = useState("");

  const submit = () => {
    const v = value.trim();
    if (!v || disabled) return;
    onSend(v);
    setValue("");
  };

  return (
    <div className="input-shell mx-[14px] mt-[6px] mb-[14px] flex items-center gap-[10px] rounded-[13px] px-[13px] py-[10px]">
      <input
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") submit();
        }}
        placeholder={t("placeholder")}
        aria-label={t("placeholder")}
        autoComplete="off"
        className="flex-1 bg-transparent font-sans text-[13.5px] text-[#eef2fa] outline-none"
      />
      <button
        type="button"
        onClick={submit}
        disabled={disabled}
        aria-label={t("send")}
        className="emo-text flex cursor-pointer text-[18px] leading-none disabled:cursor-not-allowed disabled:opacity-40"
      >
        ↑
      </button>
    </div>
  );
}
