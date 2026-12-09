"use client";

import { useTransition } from "react";

import { setUiLanguage } from "@/lib/i18n/actions";
import { cn } from "@/lib/utils";

/** EN | FR switch shown to Canadian clinics. */
export function LanguageSwitch({ locale, label }: { locale: "en" | "fr"; label: string }) {
  const [pending, start] = useTransition();
  return (
    <div role="radiogroup" aria-label={label} className={cn("inline-flex rounded-lg bg-slate-100 p-0.5", pending && "opacity-60")}>
      {(["en", "fr"] as const).map((l) => (
        <button
          key={l}
          type="button"
          role="radio"
          lang={l}
          aria-checked={locale === l}
          disabled={pending}
          onClick={() => start(() => setUiLanguage(l))}
          className={cn(
            "rounded-md px-2 py-1 text-xs font-semibold uppercase",
            locale === l ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"
          )}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
