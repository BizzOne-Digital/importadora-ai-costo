"use client";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, Trash2, Bookmark, ShoppingCart } from "lucide-react";
import { useT } from "@/components/providers/I18nProvider";
import { useStore } from "@/components/providers/StoreProvider";
import { formatMoney, safeImage } from "@/lib/format";
import { useQuote, type QLine } from "./useQuote";
import { FreeShippingBar, Totals } from "./Summary";

export function CartView() {
  const { m, locale } = useT();
  const { cart, ready, setQty, removeLine, toggleSaved } = useStore();
  const [coupon, setCoupon] = useState("");
  const [applied, setApplied] = useState("");
  const { data, loading } = useQuote(cart, { couponCode: applied || undefined }, ready);
  const active = cart.filter((l) => !l.savedForLater);

  if (ready && !cart.length) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <ShoppingCart className="mx-auto size-16 text-line" aria-hidden />
        <h1 className="mt-4 font-display text-2xl font-extrabold">{m.cart.title}</h1>
        <p className="mt-2 text-muted">{m.cart.empty}</p>
        <Link href="/products" className="gold-gradient mt-6 inline-flex rounded-lg px-6 py-3 font-bold text-navy">{m.cart.continue}</Link>
      </div>
    );
  }

  const Line = ({ l, saved }: { l: QLine; saved?: boolean }) => (
    <li className="flex gap-3 py-4 sm:gap-4">
      <Link href={`/products/${l.slug}`} className="relative size-20 shrink-0 overflow-hidden rounded-lg border border-line bg-soft sm:size-24">
        <Image src={safeImage(l.image)} alt="" fill sizes="96px" className="object-contain p-1" />
      </Link>
      <div className="min-w-0 flex-1">
        <Link href={`/products/${l.slug}`} className="line-clamp-2 font-semibold hover:text-navy-700">{l.name || "—"}</Link>
        <p className="text-xs text-muted">SKU {l.sku}</p>
        {l.available && l.unitCents != null ? (
          <p className="mt-0.5 text-sm">{m.cart.unitPrice}: <strong>{formatMoney(l.unitCents, locale)}</strong>{l.flash && <span className="ml-1 rounded bg-promo px-1.5 text-[10px] font-bold text-white">FLASH</span>}</p>
        ) : (
          <p className="mt-0.5 text-sm font-semibold text-promo">{l.reason === "out_of_stock" ? m.product.outOfStock : l.reason === "no_price" ? m.product.askPrice : m.cart.unavailable}</p>
        )}
        <div className="mt-2 flex flex-wrap items-center gap-3">
          {!saved && l.available && (
            <div className="flex h-9 items-center rounded-lg border border-line">
              <button type="button" onClick={() => setQty(l.productId, l.variantSku, l.qty - 1)} aria-label="-" className="grid size-9 place-items-center hover:bg-soft"><Minus className="size-4" /></button>
              <span className="w-10 text-center text-sm font-bold" aria-live="polite">{l.qty}</span>
              <button type="button" onClick={() => setQty(l.productId, l.variantSku, Math.min(l.stock, l.qty + 1))} aria-label="+" disabled={l.qty >= l.stock} className="grid size-9 place-items-center hover:bg-soft disabled:opacity-40"><Plus className="size-4" /></button>
            </div>
          )}
          <button type="button" onClick={() => toggleSaved(l.productId, l.variantSku)} className="flex items-center gap-1 text-sm font-semibold text-navy hover:underline">
            <Bookmark className="size-4" aria-hidden />{saved ? m.cart.moveToCart : m.cart.saveLater}
          </button>
          <button type="button" onClick={() => removeLine(l.productId, l.variantSku)} className="flex items-center gap-1 text-sm font-semibold text-promo hover:underline">
            <Trash2 className="size-4" aria-hidden />{m.cart.remove}
          </button>
        </div>
      </div>
      {!saved && <p className="shrink-0 font-display font-extrabold">{l.available ? formatMoney(l.lineCents, locale) : ""}</p>}
    </li>
  );

  return (
    <div className="mx-auto max-w-[1200px] px-3 py-8 sm:px-5">
      <h1 className="font-display text-2xl font-extrabold sm:text-3xl">{m.cart.title} ({active.reduce((a, l) => a + l.qty, 0)})</h1>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_380px]">
        <div>
          <div className="rounded-2xl border border-line bg-white px-4 shadow-card sm:px-6">
            {!data ? (
              <div className="space-y-3 py-6">{active.map((l) => <div key={l.productId + l.variantSku} className="h-20 animate-pulse rounded-lg bg-soft" />)}</div>
            ) : (
              <ul className="divide-y divide-line">{data.quote.lines.map((l) => <Line key={l.productId + l.variantSku} l={l} />)}</ul>
            )}
          </div>
          {data && data.saved.length > 0 && (
            <div className="mt-6 rounded-2xl border border-line bg-white px-4 shadow-card sm:px-6">
              <h2 className="pt-4 font-bold">{m.cart.savedForLater}</h2>
              <ul className="divide-y divide-line">{data.saved.map((l) => <Line key={l.productId + l.variantSku} l={l} saved />)}</ul>
            </div>
          )}
        </div>
        {data && active.length > 0 && (
          <aside className="h-fit space-y-4 rounded-2xl border border-line bg-white p-5 shadow-card lg:sticky lg:top-36">
            <FreeShippingBar q={data.quote} />
            <form onSubmit={(e) => { e.preventDefault(); setApplied(coupon.trim()); }} className="flex gap-2">
              <label htmlFor="coupon" className="sr-only">{m.cart.coupon}</label>
              <input id="coupon" value={coupon} onChange={(e) => setCoupon(e.target.value.toUpperCase())} placeholder={m.cart.coupon} className="h-11 min-w-0 flex-1 rounded-lg border border-line px-3 uppercase outline-none focus:border-navy" />
              <button className="h-11 rounded-lg bg-navy px-4 font-bold text-white">{m.cart.apply}</button>
            </form>
            {applied && data.quote.couponError && <p role="alert" className="text-sm font-semibold text-promo">{data.quote.couponError}</p>}
            <Totals q={data.quote} loading={loading} />
            <Link
              href={`/checkout${applied && !data.quote.couponError ? `?coupon=${encodeURIComponent(applied)}` : ""}`}
              aria-disabled={!data.quote.lines.some((l) => l.available)}
              className="promo-gradient flex h-12 items-center justify-center rounded-lg font-bold text-white shadow-sm transition hover:brightness-110 aria-disabled:pointer-events-none aria-disabled:opacity-50"
            >
              {m.cart.checkout}
            </Link>
            <Link href="/products" className="block text-center text-sm font-semibold text-navy hover:underline">{m.cart.continue}</Link>
          </aside>
        )}
      </div>
    </div>
  );
}
