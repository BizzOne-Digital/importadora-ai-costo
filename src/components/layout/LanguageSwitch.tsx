"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { useT } from "@/components/providers/I18nProvider";
import type { Locale } from "@/lib/format";

function persistLocale(l: Locale) {
  document.cookie = `iac_locale=${l}; path=/; max-age=31536000; samesite=lax`;
}

export function LanguageSwitch({ className = "", dark = true }: { className?: string; dark?: boolean }) {
  const { locale, m } = useT();
  const router = useRouter();
  const [pending, start] = useTransition();

  function set(l: Locale) {
    if (l === locale) return;
    persistLocale(l);
    start(() => router.refresh());
  }

  return (
    <div role="group" aria-label={m.header.language} className={`items-center rounded-full p-0.5 text-xs font-bold ${dark ? "bg-white/10" : "bg-soft"} ${pending ? "opacity-60" : ""} ${className}`}>
      {(["es", "en"] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => set(l)}
          aria-pressed={locale === l}
          lang={l}
          className={`rounded-full px-2.5 py-1 uppercase transition ${locale === l ? "bg-gold text-navy" : dark ? "text-white/80 hover:text-white" : "text-muted hover:text-ink"}`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
