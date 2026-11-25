import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import es from "@/messages/es.json";
import en from "@/messages/en.json";
import type { Locale } from "./format";

export type Messages = typeof es;
const dict: Record<Locale, Messages> = { es, en };

export const LOCALE_COOKIE = "iac_locale";

/** Locale comes from the persistent cookie (set by the ES/EN switcher) or the configured default. */
export const getLocale = cache(async (): Promise<Locale> => {
  const v = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (v === "es" || v === "en") return v;
  return process.env.NEXT_PUBLIC_DEFAULT_LOCALE === "en" ? "en" : "es";
});

export async function getT() {
  const locale = await getLocale();
  return { locale, m: dict[locale] };
}

export const getMessages = (l: Locale) => dict[l];

/** Simple `{name}` interpolation. */
export function fmt(s: string, vars: Record<string, string | number>) {
  return s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));
}
