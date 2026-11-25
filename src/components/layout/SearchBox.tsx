"use client";
import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { Search, Clock, X } from "lucide-react";
import { useT } from "@/components/providers/I18nProvider";
import { formatMoney, safeImage, tr } from "@/lib/format";

type Suggest = {
  products: { _id: string; slug: string; name: { es: string; en?: string }; images: string[]; priceCents: number | null; inquiryOnly: boolean }[];
  categories: { _id: string; slug: string; name: { es: string; en?: string } }[];
  brands: { _id: string; slug: string; name: string }[];
};
const RECENT_KEY = "iac_recent_search";

export function SearchBox() {
  const { m, locale } = useT();
  const router = useRouter();
  const id = useId();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<Suggest | null>(null);
  const [recent, setRecent] = useState<string[]>([]);
  const [active, setActive] = useState(-1);
  const wrap = useRef<HTMLFormElement>(null);
  const cacheRef = useRef(new Map<string, Suggest>());

  useEffect(() => {
    const close = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  // Debounced autocomplete with in-memory memo and request cancellation
  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) return;
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      const hit = cacheRef.current.get(term.toLowerCase());
      if (hit) { setData(hit); setActive(-1); return; }
      fetch(`/api/search/suggest?q=${encodeURIComponent(term)}`, { signal: ctrl.signal })
        .then((r) => r.json())
        .then((d: Suggest) => { cacheRef.current.set(term.toLowerCase(), d); setData(d); setActive(-1); })
        .catch(() => {});
    }, 220);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [q]);

  const links: { href: string; label: string }[] = data
    ? [
        ...data.products.map((p) => ({ href: `/products/${p.slug}`, label: tr(p.name, locale) })),
        ...data.categories.map((c) => ({ href: `/categories/${c.slug}`, label: tr(c.name, locale) })),
        ...data.brands.map((b) => ({ href: `/brands/${b.slug}`, label: b.name })),
      ]
    : [];

  function go(term: string) {
    const t = term.trim();
    if (!t) return;
    const next = [t, ...recent.filter((r) => r !== t)].slice(0, 6);
    setRecent(next);
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(next)); } catch {}
    setOpen(false);
    router.push(`/products?q=${encodeURIComponent(t)}`);
  }

  function onKey(e: React.KeyboardEvent) {
    if (!open) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(links.length - 1, a + 1)); }
    if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(-1, a - 1)); }
    if (e.key === "Escape") setOpen(false);
    if (e.key === "Enter" && active >= 0 && links[active]) { e.preventDefault(); setOpen(false); router.push(links[active].href); }
  }

  const showRecent = open && q.trim().length < 2 && recent.length > 0;
  const showResults = open && !!data && q.trim().length >= 2;
  let idx = -1;

  return (
    <form ref={wrap} role="search" className="relative" onSubmit={(e) => { e.preventDefault(); go(q); }}>
      <label htmlFor={id} className="sr-only">{m.header.search}</label>
      <div className="flex h-11 overflow-hidden rounded-lg bg-white ring-2 ring-transparent focus-within:ring-gold">
        <input
          id={id}
          value={q}
          onChange={(e) => { setQ(e.target.value); setOpen(true); }}
          onFocus={() => { setOpen(true); try { setRecent(JSON.parse(localStorage.getItem(RECENT_KEY) || "[]")); } catch {} }}
          onKeyDown={onKey}
          placeholder={m.header.search}
          autoComplete="off"
          role="combobox"
          aria-expanded={showRecent || showResults}
          aria-controls={`${id}-list`}
          aria-activedescendant={active >= 0 ? `${id}-opt-${active}` : undefined}
          className="min-w-0 flex-1 px-4 text-[15px] text-ink outline-none placeholder:text-muted"
        />
        {q && (
          <button type="button" onClick={() => setQ("")} className="px-2 text-muted hover:text-ink" aria-label={m.header.close}>
            <X className="size-4" />
          </button>
        )}
        <button type="submit" className="gold-gradient grid w-14 place-items-center text-navy transition hover:brightness-105" aria-label={m.header.searchBtn}>
          <Search className="size-5" strokeWidth={2.6} />
        </button>
      </div>

      {(showRecent || showResults) && (
        <div id={`${id}-list`} role="listbox" className="absolute inset-x-0 top-full z-50 mt-1.5 max-h-[70vh] overflow-auto rounded-xl border border-line bg-white p-2 text-ink shadow-lift animate-fade-up">
          {showRecent && (
            <>
              <p className="px-2 py-1 text-xs font-bold uppercase tracking-wide text-muted">{m.catalog.recent}</p>
              {recent.map((r) => (
                <button key={r} type="button" onClick={() => { setQ(r); go(r); }} className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm hover:bg-soft">
                  <Clock className="size-4 text-muted" aria-hidden /> {r}
                </button>
              ))}
            </>
          )}
          {showResults && data && (
            <>
              {data.products.length === 0 && data.categories.length === 0 && data.brands.length === 0 && (
                <p className="px-3 py-4 text-sm text-muted">{m.catalog.empty}</p>
              )}
              {data.products.map((p) => {
                idx++;
                const i = idx;
                return (
                  <Link key={p._id} id={`${id}-opt-${i}`} role="option" aria-selected={active === i} href={`/products/${p.slug}`} onClick={() => setOpen(false)}
                    className={`flex items-center gap-3 rounded-md px-2 py-1.5 ${active === i ? "bg-soft" : "hover:bg-soft"}`}>
                    <Image src={safeImage(p.images[0])} alt="" width={40} height={40} className="size-10 rounded-md bg-soft object-cover" unoptimized={!p.images[0]} />
                    <span className="flex-1 text-sm font-medium">{tr(p.name, locale)}</span>
                    <span className="text-sm font-bold text-navy">{p.priceCents != null && !p.inquiryOnly ? formatMoney(p.priceCents, locale) : ""}</span>
                  </Link>
                );
              })}
              {(data.categories.length > 0 || data.brands.length > 0) && (
                <p className="mt-1 px-2 py-1 text-xs font-bold uppercase tracking-wide text-muted">{m.catalog.suggestions}</p>
              )}
              {data.categories.map((c) => {
                idx++;
                const i = idx;
                return (
                  <Link key={c._id} id={`${id}-opt-${i}`} role="option" aria-selected={active === i} href={`/categories/${c.slug}`} onClick={() => setOpen(false)}
                    className={`block rounded-md px-2 py-2 text-sm ${active === i ? "bg-soft" : "hover:bg-soft"}`}>
                    {m.product.category}: <strong>{tr(c.name, locale)}</strong>
                  </Link>
                );
              })}
              {data.brands.map((b) => {
                idx++;
                const i = idx;
                return (
                  <Link key={b._id} id={`${id}-opt-${i}`} role="option" aria-selected={active === i} href={`/brands/${b.slug}`} onClick={() => setOpen(false)}
                    className={`block rounded-md px-2 py-2 text-sm ${active === i ? "bg-soft" : "hover:bg-soft"}`}>
                    {m.product.brand}: <strong>{b.name}</strong>
                  </Link>
                );
              })}
              <button type="submit" className="mt-1 w-full rounded-md bg-soft px-3 py-2 text-sm font-bold text-navy hover:bg-gold/30">
                {m.catalog.viewAll} “{q.trim()}”
              </button>
            </>
          )}
        </div>
      )}
    </form>
  );
}
