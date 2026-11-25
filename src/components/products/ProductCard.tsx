"use client";
import Image from "next/image";
import Link from "next/link";
import { Heart, ShoppingCart, Eye } from "lucide-react";
import { toast } from "sonner";
import { useT, interpolate } from "@/components/providers/I18nProvider";
import { useStore } from "@/components/providers/StoreProvider";
import { discountPercent, formatMoney, safeImage, tr } from "@/lib/format";
import type { ProductCard as Card } from "@/services/products";
import { Stars } from "@/components/shared/Stars";

export function ProductCard({ p, badge, priority, onQuickView }: { p: Card; badge?: string; priority?: boolean; onQuickView?: (slug: string) => void }) {
  const { m, locale } = useT();
  const { addToCart, toggleWishlist, wishlist } = useStore();
  const name = tr(p.name, locale);
  const fav = wishlist.includes(p._id);
  const purchasable = !p.inquiryOnly && p.priceCents != null && p.stock > 0;
  const off = discountPercent(p.priceCents, p.compareAtCents);

  function add() {
    if (p.hasVariants) return; // variant choice happens on detail page
    addToCart({ productId: p._id, variantSku: "" });
    toast.success(m.product.added, { description: name });
  }

  return (
    <article className="group relative flex h-full flex-col rounded-xl border border-line bg-white p-3 shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-lift">
      <div className="relative">
        {(badge || off > 0) && (
          <span className={`absolute left-0 top-0 z-10 rounded-md px-2 py-0.5 text-[11px] font-bold text-white ${off > 0 ? "bg-promo" : "bg-promo"}`}>
            {off > 0 ? `-${off}%` : badge}
          </span>
        )}
        <button
          type="button"
          onClick={() => toggleWishlist(p._id)}
          aria-pressed={fav}
          aria-label={fav ? m.product.wishlistRemove : m.product.wishlistAdd}
          className="absolute right-0 top-0 z-10 grid size-8 place-items-center rounded-full bg-white/90 text-ink shadow-sm transition hover:scale-110"
        >
          <Heart className={`size-[18px] transition ${fav ? "fill-promo text-promo" : ""}`} />
        </button>
        <Link href={`/products/${p.slug}`} className="block aspect-square overflow-hidden rounded-lg bg-soft" tabIndex={-1} aria-hidden>
          <Image
            src={safeImage(p.images[0])}
            alt=""
            width={400}
            height={400}
            sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 220px"
            priority={priority}
            className="size-full object-contain p-2 transition duration-500 group-hover:scale-105"
          />
        </Link>
        {onQuickView && (
          <button
            type="button"
            onClick={() => onQuickView(p.slug)}
            className="absolute inset-x-6 bottom-2 hidden items-center justify-center gap-1.5 rounded-full bg-navy/90 py-1.5 text-xs font-semibold text-white opacity-0 transition group-hover:opacity-100 focus:opacity-100 sm:flex"
          >
            <Eye className="size-4" aria-hidden />{m.product.quickView}
          </button>
        )}
      </div>
      {p.brand?.name && <p className="mt-2 text-[11px] font-bold uppercase tracking-wide text-muted">{p.brand.name}</p>}
      <h3 className="mt-0.5 line-clamp-2 min-h-[2.6em] text-[14px] font-semibold leading-snug text-ink">
        <Link href={`/products/${p.slug}`} className="hover:text-navy-700">{name}</Link>
      </h3>
      <div className="mt-1 min-h-5">
        {p.ratingCount > 0 ? (
          <span className="flex items-center gap-1 text-xs text-muted"><Stars value={p.ratingAvg} size={13} /> ({p.ratingCount})</span>
        ) : null}
      </div>
      <div className="mt-auto flex items-end justify-between gap-2 pt-2">
        <div>
          {p.inquiryOnly || p.priceCents == null ? (
            <span className="text-sm font-bold text-navy">{m.product.askPrice}</span>
          ) : (
            <>
              <span className={`font-display text-lg font-extrabold sm:text-xl ${off > 0 ? "text-promo" : "text-ink"}`}>{formatMoney(p.priceCents, locale)}</span>
              {off > 0 && <span className="ml-1.5 text-xs text-muted line-through">{formatMoney(p.compareAtCents, locale)}</span>}
            </>
          )}
          <p className={`text-[11px] font-semibold ${p.stock > 0 ? (p.stock <= 5 ? "text-promo" : "text-wa") : "text-muted"}`}>
            {p.stock > 0 ? (p.stock <= 5 ? interpolate(m.product.lowStock, { n: p.stock }) : m.product.inStock) : m.product.outOfStock}
          </p>
        </div>
        {purchasable && !p.hasVariants ? (
          <button type="button" onClick={add} aria-label={`${m.product.addToCart}: ${name}`} className="gold-gradient grid size-10 shrink-0 place-items-center rounded-lg text-navy shadow-sm transition hover:scale-105 active:scale-95">
            <ShoppingCart className="size-5" strokeWidth={2.2} />
          </button>
        ) : (
          <Link href={`/products/${p.slug}`} aria-label={name} className="grid size-10 shrink-0 place-items-center rounded-lg border border-line text-navy hover:bg-soft">
            <Eye className="size-5" />
          </Link>
        )}
      </div>
    </article>
  );
}
