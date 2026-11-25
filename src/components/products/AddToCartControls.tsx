"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Minus, Plus, ShoppingCart, Zap, Heart } from "lucide-react";
import { toast } from "sonner";
import { useT, interpolate } from "@/components/providers/I18nProvider";
import { useStore } from "@/components/providers/StoreProvider";
import { WhatsAppIcon } from "@/components/shared/BrandIcons";
import { formatMoney, tr, whatsappLink, type Locale } from "@/lib/format";

type L = { es: string; en?: string };
export type DetailProduct = {
  _id: string;
  slug: string;
  sku: string;
  name: L;
  shortDescription: L;
  images: string[];
  priceCents: number | null;
  compareAtCents: number | null;
  stock: number;
  inquiryOnly: boolean;
  brand?: { name: string; slug: string } | null;
  variants: { sku: string; name: L; color?: string; size?: string; priceCents: number | null; stock: number; image?: string }[];
  wholesaleTiers: { minQty: number; priceCents: number }[];
};

/** Unit price for a quantity: variant price → base price, then best wholesale tier. Display only; server recomputes. */
export function unitPriceFor(p: DetailProduct, variantSku: string, qty: number) {
  const v = p.variants.find((x) => x.sku === variantSku);
  let price = v?.priceCents ?? p.priceCents;
  if (price == null) return null;
  for (const t of [...p.wholesaleTiers].sort((a, b) => a.minQty - b.minQty)) if (qty >= t.minQty) price = Math.min(price, t.priceCents);
  return price;
}

export function AddToCartControls({ p, compact, whatsapp, onVariant }: { p: DetailProduct; compact?: boolean; whatsapp?: string; onVariant?: (img?: string) => void }) {
  const { m, locale } = useT();
  const router = useRouter();
  const { addToCart, toggleWishlist, wishlist } = useStore();
  const [variant, setVariant] = useState(p.variants.find((v) => v.stock > 0)?.sku ?? p.variants[0]?.sku ?? "");
  const [qty, setQty] = useState(1);

  const v = p.variants.find((x) => x.sku === variant);
  const stock = v ? v.stock : p.stock;
  const unit = unitPriceFor(p, variant, qty);
  const purchasable = !p.inquiryOnly && unit != null && stock > 0;
  const fav = wishlist.includes(p._id);

  const waText = useMemo(() => {
    const name = tr(p.name, locale);
    const vName = v ? ` (${tr(v.name, locale)})` : "";
    const price = unit != null && !p.inquiryOnly ? ` — ${formatMoney(unit, locale as Locale)} c/u` : "";
    const url = typeof window !== "undefined" ? `${window.location.origin}/products/${p.slug}` : `/products/${p.slug}`;
    return locale === "es"
      ? `Hola, quiero pedir: ${qty} x ${name}${vName}${price}. SKU ${v?.sku ?? p.sku}. ${url}`
      : `Hello, I'd like to order: ${qty} x ${name}${vName}${price}. SKU ${v?.sku ?? p.sku}. ${url}`;
  }, [p, v, qty, unit, locale]);

  function add(buy = false) {
    if (!purchasable) return;
    addToCart({ productId: p._id, variantSku: variant, qty });
    if (buy) router.push("/checkout");
    else toast.success(m.product.added, { description: `${qty} × ${tr(p.name, locale)}` });
  }

  return (
    <div className="space-y-4">
      {p.variants.length > 0 && (
        <fieldset>
          <legend className="mb-2 text-sm font-bold">{m.product.variant}: <span className="font-normal">{v ? tr(v.name, locale) : ""}</span></legend>
          <div className="flex flex-wrap gap-2">
            {p.variants.map((x) => (
              <button
                key={x.sku}
                type="button"
                onClick={() => { setVariant(x.sku); onVariant?.(x.image); }}
                aria-pressed={variant === x.sku}
                disabled={x.stock <= 0}
                className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 disabled:line-through ${variant === x.sku ? "border-navy bg-navy text-white" : "border-line hover:border-navy"}`}
              >
                {x.color && <span className="size-4 rounded-full ring-1 ring-black/10" style={{ background: x.color }} aria-hidden />}
                {tr(x.name, locale) || x.size || x.sku}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      {!compact && unit != null && !p.inquiryOnly && (
        <p className="font-display text-3xl font-extrabold text-navy">
          {formatMoney(unit, locale)}
          {p.compareAtCents && p.compareAtCents > unit && <span className="ml-2 text-base font-medium text-muted line-through">{formatMoney(p.compareAtCents, locale)}</span>}
        </p>
      )}

      <p className={`text-sm font-bold ${stock > 0 ? (stock <= 5 ? "text-promo" : "text-wa") : "text-muted"}`} aria-live="polite">
        {stock > 0 ? (stock <= 5 ? interpolate(m.product.lowStock, { n: stock }) : m.product.inStock) : m.product.outOfStock}
      </p>

      {purchasable && (
        <div className="flex items-center gap-3">
          <span className="text-sm font-bold">{m.product.quantity}</span>
          <div className="flex h-11 items-center rounded-lg border border-line">
            <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="-" className="grid size-11 place-items-center hover:bg-soft"><Minus className="size-4" /></button>
            <input type="number" min={1} max={stock} value={qty} aria-label={m.product.quantity}
              onChange={(e) => setQty(Math.max(1, Math.min(stock, Number(e.target.value) || 1)))}
              className="h-full w-14 border-x border-line text-center font-bold outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none" />
            <button type="button" onClick={() => setQty((q) => Math.min(stock, q + 1))} aria-label="+" className="grid size-11 place-items-center hover:bg-soft"><Plus className="size-4" /></button>
          </div>
        </div>
      )}

      <div className={`grid gap-2.5 ${compact ? "" : "sm:grid-cols-2"}`}>
        {purchasable ? (
          <>
            <button type="button" onClick={() => add()} className="gold-gradient flex h-12 items-center justify-center gap-2 rounded-lg font-bold text-navy shadow-sm transition hover:brightness-105 active:scale-[.98]">
              <ShoppingCart className="size-5" aria-hidden />{m.product.addToCart}
            </button>
            <button type="button" onClick={() => add(true)} className="promo-gradient flex h-12 items-center justify-center gap-2 rounded-lg font-bold text-white shadow-sm transition hover:brightness-110 active:scale-[.98]">
              <Zap className="size-5" aria-hidden />{m.product.buyNow}
            </button>
          </>
        ) : (
          <p className="rounded-lg bg-soft px-4 py-3 text-sm font-semibold text-navy sm:col-span-2">{p.inquiryOnly || unit == null ? m.product.askPrice : m.product.outOfStock}</p>
        )}
        {whatsapp && (
          <a href={whatsappLink(whatsapp, waText)} target="_blank" rel="noopener noreferrer" className={`flex h-12 items-center justify-center gap-2 rounded-lg bg-wa font-bold text-white transition hover:brightness-110 ${compact ? "" : "sm:col-span-2"}`}>
            <WhatsAppIcon className="size-5" />{m.product.orderWhatsapp}
          </a>
        )}
        {!compact && (
          <button type="button" onClick={() => toggleWishlist(p._id)} aria-pressed={fav} className="flex h-11 items-center justify-center gap-2 rounded-lg border border-line font-semibold hover:bg-soft sm:col-span-2">
            <Heart className={`size-5 ${fav ? "fill-promo text-promo" : ""}`} aria-hidden />{fav ? m.product.wishlistRemove : m.product.wishlistAdd}
          </button>
        )}
      </div>
    </div>
  );
}
