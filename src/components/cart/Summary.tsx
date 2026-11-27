"use client";
import { Truck } from "lucide-react";
import { useT, interpolate } from "@/components/providers/I18nProvider";
import { formatMoney } from "@/lib/format";
import type { QuoteData } from "./useQuote";

function VipNote({ q }: { q: QuoteData }) {
  const { m, locale } = useT();
  const v = q.vipShipping;
  if (!q.isVip || !v || v.eligible || !v.reason) return null;
  const text = v.reason === "min_order" ? interpolate(m.vip.shipNoteMin, { x: formatMoney(v.minOrderCents, locale) })
    : v.reason === "weight" ? interpolate(m.vip.shipNoteWeight, { w: v.maxWeightLb })
    : m.vip.shipNoteUnknown;
  return <p className="rounded-lg bg-navy/5 px-3 py-2 text-xs font-semibold text-navy">VIP · {text}</p>;
}

export function FreeShippingBar({ q }: { q: QuoteData }) {
  return <><VipNote q={q} /><FreeShippingBarInner q={q} /></>;
}

function FreeShippingBarInner({ q }: { q: QuoteData }) {
  const { m, locale } = useT();
  if (q.freeShipping) return <p className="flex items-center gap-2 rounded-lg bg-wa/10 px-3 py-2 text-sm font-bold text-wa"><Truck className="size-5" aria-hidden />{m.cart.freeShippingReached}</p>;
  if (q.freeShippingRemainingCents == null) return null;
  const total = q.subtotalCents - q.discountCents + q.freeShippingRemainingCents;
  const pct = Math.min(100, Math.round(((q.subtotalCents - q.discountCents) / total) * 100));
  return (
    <div className="rounded-lg bg-cream p-3">
      <p className="flex items-center gap-2 text-sm font-bold text-navy"><Truck className="size-5" aria-hidden />{interpolate(m.cart.freeShippingLeft, { x: formatMoney(q.freeShippingRemainingCents, locale) })}</p>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-white" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className="gold-gradient h-full rounded-full transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function Totals({ q, loading }: { q: QuoteData; loading?: boolean }) {
  const { m, locale } = useT();
  const row = "flex justify-between py-1.5 text-[15px]";
  return (
    <dl className={`transition ${loading ? "opacity-50" : ""}`} aria-busy={loading}>
      <div className={row}><dt>{m.cart.subtotal}</dt><dd>{formatMoney(q.subtotalCents, locale)}</dd></div>
      {q.discounts.map((d) => (
        <div key={d.code} className={`${row} text-wa`}><dt>{d.label}</dt><dd>−{formatMoney(d.amountCents, locale)}</dd></div>
      ))}
      <div className={row}><dt>{m.cart.shipping}</dt><dd>{q.shippingCents == null ? <span className="text-sm text-muted">{m.cart.calcAtCheckout}</span> : formatMoney(q.shippingCents, locale)}</dd></div>
      {q.taxCents > 0 && <div className={row}><dt>{m.cart.taxes}</dt><dd>{formatMoney(q.taxCents, locale)}</dd></div>}
      <div className="mt-2 flex justify-between border-t border-line pt-3 text-lg font-extrabold"><dt>{m.cart.total}</dt><dd className="text-navy">{formatMoney(q.totalCents, locale)}</dd></div>
    </dl>
  );
}
