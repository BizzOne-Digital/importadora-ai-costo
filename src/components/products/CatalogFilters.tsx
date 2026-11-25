"use client";
import { useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SlidersHorizontal, X } from "lucide-react";
import { useT } from "@/components/providers/I18nProvider";

type Opt = { slug: string; name: string };

/** URL-driven filters; desktop sidebar, mobile drawer. */
export function CatalogFilters({ categories, brands, hideCategory, hideBrand }: { categories: Opt[]; brands: Opt[]; hideCategory?: boolean; hideBrand?: boolean }) {
  const { m } = useT();
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();

  function set(patch: Record<string, string | null>) {
    const u = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v) u.set(k, v);
      else u.delete(k);
    }
    u.delete("page");
    start(() => router.push(`${path}${u.toString() ? `?${u}` : ""}`, { scroll: false }));
  }
  const toggle = (k: string) => set({ [k]: sp.get(k) === "1" ? null : "1" });

  const body = (
    <div className={`space-y-6 ${pending ? "opacity-60" : ""}`}>
      <div>
        <label htmlFor="sort" className="mb-1.5 block text-sm font-bold">{m.catalog.sort}</label>
        <select id="sort" value={sp.get("sort") ?? ""} onChange={(e) => set({ sort: e.target.value || null })} className="h-10 w-full rounded-lg border border-line bg-white px-2 text-sm">
          <option value="">{m.catalog.sortRelevance}</option>
          <option value="popular">{m.catalog.sortPopular}</option>
          <option value="price_asc">{m.catalog.sortPriceAsc}</option>
          <option value="price_desc">{m.catalog.sortPriceDesc}</option>
          <option value="newest">{m.catalog.sortNewest}</option>
          <option value="rating">{m.catalog.sortRating}</option>
        </select>
      </div>
      {!hideCategory && categories.length > 0 && (
        <div>
          <label htmlFor="f-cat" className="mb-1.5 block text-sm font-bold">{m.product.category}</label>
          <select id="f-cat" value={sp.get("category") ?? ""} onChange={(e) => set({ category: e.target.value || null })} className="h-10 w-full rounded-lg border border-line bg-white px-2 text-sm">
            <option value="">—</option>
            {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </select>
        </div>
      )}
      {!hideBrand && brands.length > 0 && (
        <div>
          <label htmlFor="f-brand" className="mb-1.5 block text-sm font-bold">{m.product.brand}</label>
          <select id="f-brand" value={sp.get("brand") ?? ""} onChange={(e) => set({ brand: e.target.value || null })} className="h-10 w-full rounded-lg border border-line bg-white px-2 text-sm">
            <option value="">—</option>
            {brands.map((b) => <option key={b.slug} value={b.slug}>{b.name}</option>)}
          </select>
        </div>
      )}
      <form
        onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); set({ min: String(f.get("min") || "") || null, max: String(f.get("max") || "") || null }); }}
      >
        <p className="mb-1.5 text-sm font-bold">{m.catalog.price} (USD)</p>
        <div className="flex gap-2">
          <input name="min" type="number" min={0} step="0.01" defaultValue={sp.get("min") ?? ""} placeholder={m.catalog.min} aria-label={m.catalog.min} className="h-10 w-full rounded-lg border border-line px-2 text-sm" />
          <input name="max" type="number" min={0} step="0.01" defaultValue={sp.get("max") ?? ""} placeholder={m.catalog.max} aria-label={m.catalog.max} className="h-10 w-full rounded-lg border border-line px-2 text-sm" />
        </div>
        <button className="mt-2 h-9 w-full rounded-lg bg-navy text-sm font-bold text-white">{m.catalog.apply}</button>
      </form>
      <div>
        <label htmlFor="f-rating" className="mb-1.5 block text-sm font-bold">{m.catalog.rating}</label>
        <select id="f-rating" value={sp.get("rating") ?? ""} onChange={(e) => set({ rating: e.target.value || null })} className="h-10 w-full rounded-lg border border-line bg-white px-2 text-sm">
          <option value="">—</option>
          {[4, 3, 2].map((r) => <option key={r} value={r}>{r}+ ★</option>)}
        </select>
      </div>
      <fieldset className="space-y-2">
        {[["stock", m.catalog.inStockOnly], ["sale", m.catalog.onSale], ["wholesale", m.catalog.wholesale], ["new", m.catalog.newArrivals]].map(([k, label]) => (
          <label key={k} className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={sp.get(k) === "1"} onChange={() => toggle(k)} className="size-4 accent-navy" />{label}
          </label>
        ))}
      </fieldset>
      <button type="button" onClick={() => start(() => router.push(path + (sp.get("q") ? `?q=${encodeURIComponent(sp.get("q")!)}` : "")))} className="text-sm font-bold text-promo hover:underline">{m.catalog.clear}</button>
    </div>
  );

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="flex h-11 items-center justify-center gap-2 rounded-lg border border-line font-semibold lg:hidden">
        <SlidersHorizontal className="size-5" aria-hidden />{m.catalog.filters}
      </button>
      <aside className="hidden lg:block" aria-label={m.catalog.filters}>
        <div className="sticky top-36 rounded-2xl border border-line bg-white p-5 shadow-card">{body}</div>
      </aside>
      {open && (
        <div className="fixed inset-0 z-[60] lg:hidden" role="dialog" aria-modal="true" aria-label={m.catalog.filters}>
          <div className="absolute inset-0 bg-navy-900/50" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 right-0 w-[86%] max-w-sm overflow-y-auto bg-white p-5 animate-fade-up">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-extrabold">{m.catalog.filters}</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label={m.common.close} className="grid size-9 place-items-center rounded-full bg-soft"><X className="size-5" /></button>
            </div>
            {body}
          </div>
        </div>
      )}
    </>
  );
}
