/** Shared (client + server) formatting helpers. Money is integer cents in USD. */
export type Locale = "es" | "en";
export const LOCALES: Locale[] = ["es", "en"];

export function formatMoney(cents: number | null | undefined, locale: Locale = "es") {
  if (cents == null) return "";
  return new Intl.NumberFormat(locale === "es" ? "es-EC" : "en-US", { style: "currency", currency: "USD" }).format(cents / 100);
}

export const toCents = (dollars: number) => Math.round(dollars * 100);

/** Pick a localized string with Spanish fallback. */
export function tr(v: { es?: string; en?: string } | string | null | undefined, locale: Locale) {
  if (!v) return "";
  if (typeof v === "string") return v;
  return (locale === "en" ? v.en || v.es : v.es || v.en) ?? "";
}

/** Legacy disk uploads (`/uploads/...`) do not survive serverless deploys: use placeholder. */
export function safeImage(url?: string | null, fallback = "/images/placeholders/product.svg") {
  if (!url || url.startsWith("/uploads/")) return fallback;
  return url;
}

export function slugify(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 80);
}

export function discountPercent(price?: number | null, compareAt?: number | null) {
  if (!price || !compareAt || compareAt <= price) return 0;
  return Math.round((1 - price / compareAt) * 100);
}

export function whatsappLink(number: string, text: string) {
  const n = number.replace(/\D/g, "");
  const full = n.startsWith("0") ? `593${n.slice(1)}` : n; // Ecuador local → international
  return `https://wa.me/${full}?text=${encodeURIComponent(text)}`;
}

export const STORE_TZ = "America/Guayaquil";
