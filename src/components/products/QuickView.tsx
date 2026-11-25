"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { X } from "lucide-react";
import { useT } from "@/components/providers/I18nProvider";
import { formatMoney, safeImage, tr } from "@/lib/format";
import { AddToCartControls, type DetailProduct } from "./AddToCartControls";

/** Lazy-loaded quick view dialog; fetches product JSON on open. */
export function QuickView({ slug, onClose }: { slug: string; onClose: () => void }) {
  const { m, locale } = useT();
  const [p, setP] = useState<DetailProduct | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    fetch(`/api/products/${encodeURIComponent(slug)}`, { signal: ctrl.signal }).then((r) => r.json()).then((d) => d.product && setP(d.product)).catch(() => {});
    const prev = document.activeElement as HTMLElement | null;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    ref.current?.focus();
    return () => { ctrl.abort(); document.removeEventListener("keydown", esc); document.body.style.overflow = ""; prev?.focus(); };
  }, [slug, onClose]);

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-navy-900/60 p-3" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={m.product.quickView} className="relative max-h-[92vh] w-full max-w-3xl overflow-auto rounded-2xl bg-white p-5 shadow-lift outline-none animate-fade-up">
        <button type="button" onClick={onClose} aria-label={m.common.close} className="absolute right-3 top-3 z-10 grid size-9 place-items-center rounded-full bg-soft hover:bg-line"><X className="size-5" /></button>
        {!p ? (
          <div className="grid gap-5 sm:grid-cols-2"><div className="aspect-square animate-pulse rounded-xl bg-soft" /><div className="space-y-3"><div className="h-6 w-3/4 animate-pulse rounded bg-soft" /><div className="h-6 w-1/3 animate-pulse rounded bg-soft" /></div></div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="relative aspect-square overflow-hidden rounded-xl bg-soft">
              <Image src={safeImage(p.images[0])} alt={tr(p.name, locale)} fill sizes="400px" className="object-contain p-3" />
            </div>
            <div>
              {p.brand && <p className="text-xs font-bold uppercase text-muted">{p.brand.name}</p>}
              <h2 className="mt-1 font-display text-xl font-extrabold">{tr(p.name, locale)}</h2>
              {p.priceCents != null && !p.inquiryOnly && <p className="mt-2 font-display text-2xl font-extrabold text-navy">{formatMoney(p.priceCents, locale)}</p>}
              <p className="mt-2 line-clamp-4 text-sm text-muted">{tr(p.shortDescription, locale)}</p>
              <div className="mt-4"><AddToCartControls p={p} compact /></div>
              <Link href={`/products/${p.slug}`} className="mt-4 inline-block text-sm font-bold text-navy hover:underline">{m.common.viewMore} →</Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
