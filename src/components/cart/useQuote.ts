"use client";
import { useEffect, useState } from "react";
import { useT } from "@/components/providers/I18nProvider";
import type { CartLine } from "@/components/providers/StoreProvider";

export type QLine = {
  productId: string; variantSku: string; qty: number; sku: string; name: string; slug: string; image: string;
  unitCents: number | null; lineCents: number; available: boolean; stock: number; reason?: string; flash?: boolean;
};
export type QuoteData = {
  lines: QLine[]; subtotalCents: number; discounts: { code: string; label: string; amountCents: number }[]; discountCents: number;
  shippingCents: number | null; freeShipping: boolean; freeShippingRemainingCents: number | null; taxCents: number; totalCents: number;
  couponError?: string; isVip: boolean;
  vipShipping?: { eligible: boolean; reason?: "min_order" | "weight" | "weight_unknown"; minOrderCents: number; maxWeightLb: number; weightLb: number | null };
};
type Result = { quote: QuoteData; saved: QLine[] };

/** Debounced server quote for the current cart + checkout context. `loading` is derived from request keys. */
export function useQuote(cart: CartLine[], ctx: { email?: string; couponCode?: string; shippingRuleId?: string; province?: string; city?: string }, enabled = true) {
  const { locale } = useT();
  const key = JSON.stringify({ cart, ctx, locale });
  const [state, setState] = useState<{ key: string; data: Result | null } | null>(null);

  useEffect(() => {
    if (!enabled || !cart.length) return;
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      fetch("/api/cart/quote", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ items: cart, ...ctx, locale }), signal: ctrl.signal })
        .then((r) => r.json())
        .then((d) => setState({ key, data: d.success ? { quote: d.quote, saved: d.saved } : null }))
        .catch(() => {});
    }, 250);
    return () => { clearTimeout(t); ctrl.abort(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` captures cart/ctx/locale
  }, [key, enabled]);

  if (!cart.length) return { data: null, loading: false };
  return { data: state?.data ?? null, loading: state?.key !== key };
}
