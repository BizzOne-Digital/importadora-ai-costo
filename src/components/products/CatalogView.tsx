import Link from "next/link";
import { getT, fmt } from "@/lib/i18n";
import { tr } from "@/lib/format";
import { getBrands, getCategoryTree } from "@/services/site";
import { queryCatalog, SORTS, type CatalogQuery } from "@/services/products";
import { ProductRail } from "./ProductRail";
import { CatalogFilters } from "./CatalogFilters";

export type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const num = (v?: string) => (v && !Number.isNaN(Number(v)) ? Math.round(Number(v) * 100) : undefined);

/** Parse URL search params into a validated catalog query. */
export function parseQuery(sp: SP, fixed: Partial<CatalogQuery> = {}): CatalogQuery {
  const sort = one(sp.sort);
  return {
    q: one(sp.q)?.slice(0, 80),
    category: one(sp.category),
    subcategory: one(sp.sub),
    brand: one(sp.brand),
    min: num(one(sp.min)),
    max: num(one(sp.max)),
    rating: one(sp.rating) ? Math.min(5, Number(one(sp.rating)) || 0) : undefined,
    inStock: one(sp.stock) === "1",
    onSale: one(sp.sale) === "1",
    wholesale: one(sp.wholesale) === "1",
    isNew: one(sp.new) === "1",
    sort: (SORTS as readonly string[]).includes(sort ?? "") ? (sort as CatalogQuery["sort"]) : undefined,
    page: Number(one(sp.page)) || 1,
    ...fixed,
  };
}

/** Server-rendered catalog: filters in URL, server pagination. */
export async function CatalogView({ title, intro, sp, basePath, fixed = {} }: { title: string; intro?: string; sp: SP; basePath: string; fixed?: Partial<CatalogQuery> }) {
  const query = parseQuery(sp, fixed);
  const [{ m, locale }, res, tree, brands] = await Promise.all([getT(), queryCatalog(query), getCategoryTree(), getBrands()]);

  const pageHref = (p: number) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) if (typeof v === "string" && k !== "page") u.set(k, v);
    if (p > 1) u.set("page", String(p));
    const s = u.toString();
    return `${basePath}${s ? `?${s}` : ""}`;
  };

  return (
    <div className="mx-auto max-w-[1440px] px-3 py-6 sm:px-5">
      <nav aria-label="Breadcrumb" className="mb-3 text-sm text-muted">
        <Link href="/" className="hover:underline">{m.common.home}</Link> / <span className="text-ink">{title}</span>
      </nav>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold sm:text-3xl">{query.q ? `“${query.q}”` : title}</h1>
          {intro && <p className="mt-1 max-w-2xl text-muted">{intro}</p>}
          <p className="mt-1 text-sm text-muted" aria-live="polite">{fmt(m.catalog.results, { n: res.total })}</p>
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <CatalogFilters
          categories={tree.map((c) => ({ slug: c.slug, name: tr(c.name, locale) }))}
          brands={brands.map((b) => ({ slug: b.slug, name: b.name }))}
          hideCategory={!!fixed.category}
          hideBrand={!!fixed.brand}
        />
        <div>
          {res.items.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-line bg-soft p-10 text-center text-muted">{res.total === 0 && !Object.keys(sp).length ? m.catalog.emptyCatalog : m.catalog.empty}</p>
          ) : (
            <ProductRail products={res.items} />
          )}
          {res.pages > 1 && (
            <nav aria-label="Paginación" className="mt-8 flex items-center justify-center gap-3">
              {res.page > 1 && <Link href={pageHref(res.page - 1)} className="rounded-lg border border-line px-4 py-2 font-semibold hover:bg-soft">{m.catalog.prev}</Link>}
              <span className="text-sm text-muted">{fmt(m.catalog.page, { p: res.page, t: res.pages })}</span>
              {res.page < res.pages && <Link href={pageHref(res.page + 1)} className="rounded-lg border border-line px-4 py-2 font-semibold hover:bg-soft">{m.catalog.next}</Link>}
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}
