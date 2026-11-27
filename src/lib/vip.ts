import { tr, type Locale } from "./format";

/** Admin-edited VIP terms (one condition per line); undefined → bundled defaults. */
export function vipTerms(plan: { terms?: { es?: string; en?: string } } | null | undefined, locale: Locale) {
  const lines = tr(plan?.terms as { es: string; en?: string } | undefined, locale)
    .split("\n")
    .map((l) => l.replace(/^[-•]\s*/, "").trim())
    .filter(Boolean);
  return lines.length ? lines : undefined;
}
