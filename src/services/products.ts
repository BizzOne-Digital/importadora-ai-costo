import "server-only";
import { cachedQuery as unstable_cache, dbRead } from "@/lib/cache";
import type { SortOrder } from "mongoose";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Filter = Record<string, any>;
import { TAGS } from "@/config/site";
import { Product, Category, Brand } from "@/models/catalog";

export const CARD_FIELDS = "slug sku name images priceCents compareAtCents stock inquiryOnly ratingAvg ratingCount brand variants.stock variants.priceCents publishedAt salesCount isWholesale";

export type ProductCard = {
  _id: string;
  slug: string;
  sku: string;
  name: { es: string; en?: string };
  images: string[];
  priceCents: number | null;
  compareAtCents: number | null;
  stock: number;
  inquiryOnly: boolean;
  ratingAvg: number;
  ratingCount: number;
  brand?: { name: string; slug: string } | null;
  publishedAt?: string;
  hasVariants?: boolean;
};

function toCard(p: Record<string, unknown>): ProductCard {
  const variants = (p.variants as { stock: number }[] | undefined) ?? [];
  return {
    ...(p as unknown as ProductCard),
    stock: variants.length ? variants.reduce((a, v) => a + (v.stock || 0), 0) : (p.stock as number),
    hasVariants: variants.length > 0,
  };
}

const run = dbRead;
/** For non-cached reads: resolve dbRead fallbacks to a value. */
async function uncached<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    if ((e as Error).message === "fallback") return (e as unknown as { value: T }).value ?? fallback;
    throw e;
  }
}

export const getBestSellers = unstable_cache(
  (limit: number) =>
    run(async () => {
      // Real sales first; fall back to admin-curated featured products.
      let docs = await Product.find({ status: "published", salesCount: { $gt: 0 } }).sort({ salesCount: -1 }).limit(limit).select(CARD_FIELDS).populate("brand", "name slug").lean();
      if (docs.length < limit) {
        const more = await Product.find({ status: "published", featured: true, _id: { $nin: docs.map((d) => d._id) } }).sort({ updatedAt: -1 }).limit(limit - docs.length).select(CARD_FIELDS).populate("brand", "name slug").lean();
        docs = [...docs, ...more];
      }
      return docs.map((d) => toCard(d as never));
    }, [] as ProductCard[]),
  ["best-sellers-v1"],
  { tags: [TAGS.products], revalidate: 3600 },
);

export const getNewProducts = unstable_cache(
  (limit: number) =>
    run(async () => {
      const docs = await Product.find({ status: "published" }).sort({ publishedAt: -1 }).limit(limit).select(CARD_FIELDS).populate("brand", "name slug").lean();
      return docs.map((d) => toCard(d as never));
    }, [] as ProductCard[]),
  ["new-products-v1"],
  { tags: [TAGS.products], revalidate: 3600 },
);

export const getProductBySlug = unstable_cache(
  (slug: string) =>
    run(async () => {
      const p = await Product.findOne({ slug, status: "published" })
        .populate("brand", "name slug")
        .populate("category", "name slug")
        .populate("subcategory", "name slug")
        .lean();
      if (!p) return null;
      const relatedIds = p.related?.length ? p.related : [];
      const [related, bundle] = await Promise.all([
        Product.find(
          relatedIds.length ? { _id: { $in: relatedIds }, status: "published" } : { category: p.category, status: "published", _id: { $ne: p._id } },
        ).limit(8).select(CARD_FIELDS).populate("brand", "name slug").lean(),
        p.bundle?.length ? Product.find({ _id: { $in: p.bundle }, status: "published" }).select(CARD_FIELDS).lean() : [],
      ]);
      return { product: p, related: related.map((d) => toCard(d as never)), bundle: bundle.map((d) => toCard(d as never)) };
    }, null),
  ["product-detail-v1"],
  { tags: [TAGS.products], revalidate: 3600 },
);

export const SORTS = ["relevance", "popular", "price_asc", "price_desc", "newest", "rating"] as const;
export type CatalogQuery = {
  q?: string;
  category?: string;
  subcategory?: string;
  brand?: string;
  min?: number;
  max?: number;
  rating?: number;
  inStock?: boolean;
  onSale?: boolean;
  wholesale?: boolean;
  isNew?: boolean;
  sort?: (typeof SORTS)[number];
  page?: number;
};
export const PAGE_SIZE = 24;

/** Server-side filtered + paginated catalog query. Never returns the full catalog. */
export async function queryCatalog(q: CatalogQuery) {
  return uncached(() => run(async () => {
    const filter: Filter = { status: "published" };
    const [cat, sub, brand] = await Promise.all([
      q.category ? Category.findOne({ slug: q.category }).select("_id parent").lean() : null,
      q.subcategory ? Category.findOne({ slug: q.subcategory }).select("_id").lean() : null,
      q.brand ? Brand.findOne({ slug: q.brand }).select("_id").lean() : null,
    ]);
    if (q.category) {
      if (!cat) return { items: [], total: 0, page: 1, pages: 0 };
      // A root category matches products in it or any child category
      filter.$or = [{ category: cat._id }, { subcategory: cat._id }];
    }
    if (q.subcategory && sub) filter.subcategory = sub._id;
    if (q.brand) {
      if (!brand) return { items: [], total: 0, page: 1, pages: 0 };
      filter.brand = brand._id;
    }
    if (q.min != null || q.max != null) {
      filter.priceCents = { $ne: null, ...(q.min != null ? { $gte: q.min } : {}), ...(q.max != null ? { $lte: q.max } : {}) };
    }
    if (q.rating) filter.ratingAvg = { $gte: q.rating };
    if (q.inStock) filter.$and = [...((filter.$and as object[]) ?? []), { $or: [{ stock: { $gt: 0 } }, { "variants.stock": { $gt: 0 } }] }];
    if (q.onSale) filter.$expr = { $gt: ["$compareAtCents", "$priceCents"] };
    if (q.wholesale) filter.$and = [...((filter.$and as object[]) ?? []), { $or: [{ isWholesale: true }, { "wholesaleTiers.0": { $exists: true } }] }];
    if (q.isNew) filter.publishedAt = { $gte: new Date(Date.now() - 30 * 864e5) };

    const text = q.q?.trim().slice(0, 80);
    let sort: Record<string, SortOrder | { $meta: "textScore" }> = { publishedAt: -1 };
    let projection: Filter | string = CARD_FIELDS;
    if (text) {
      filter.$text = { $search: text };
      if (!q.sort || q.sort === "relevance") {
        sort = { score: { $meta: "textScore" } };
        projection = { ...Object.fromEntries(CARD_FIELDS.split(" ").map((f) => [f, 1])), score: { $meta: "textScore" } };
      }
    }
    if (q.sort === "popular") sort = { salesCount: -1 };
    if (q.sort === "price_asc") sort = { priceCents: 1 };
    if (q.sort === "price_desc") sort = { priceCents: -1 };
    if (q.sort === "newest") sort = { publishedAt: -1 };
    if (q.sort === "rating") sort = { ratingAvg: -1, ratingCount: -1 };

    const page = Math.max(1, Math.min(500, q.page ?? 1));
    let [items, total] = await Promise.all([
      Product.find(filter).sort(sort).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE).select(projection).populate("brand", "name slug").lean(),
      Product.countDocuments(filter),
    ]);

    // Fallback to prefix/partial matching (e.g. "esma", SKU fragments) when full-text finds nothing.
    if (text && total === 0) {
      delete filter.$text;
      const rx = new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [{ "name.es": rx }, { "name.en": rx }, { sku: rx }, { keywords: rx }];
      [items, total] = await Promise.all([
        Product.find(filter).sort({ salesCount: -1 }).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE).select(CARD_FIELDS).populate("brand", "name slug").lean(),
        Product.countDocuments(filter),
      ]);
    }
    return { items: items.map((d) => toCard(d as never)), total, page, pages: Math.ceil(total / PAGE_SIZE) };
  }, { items: [] as ProductCard[], total: 0, page: 1, pages: 0 }), { items: [] as ProductCard[], total: 0, page: 1, pages: 0 });
}

/** Lightweight autocomplete: products + matching categories/brands. */
export async function suggest(term: string) {
  return uncached(() => run(async () => {
    const t = term.trim().slice(0, 60);
    if (t.length < 2) return { products: [], categories: [], brands: [] };
    const rx = new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    const [products, categories, brands] = await Promise.all([
      Product.find({ status: "published", $or: [{ "name.es": rx }, { "name.en": rx }, { sku: rx }, { keywords: rx }] })
        .sort({ salesCount: -1 }).limit(6).select("slug name images priceCents inquiryOnly").lean(),
      Category.find({ visible: true, $or: [{ "name.es": rx }, { "name.en": rx }] }).limit(4).select("slug name").lean(),
      Brand.find({ visible: true, name: rx }).limit(4).select("slug name").lean(),
    ]);
    return { products, categories, brands };
  }, { products: [], categories: [], brands: [] }), { products: [], categories: [], brands: [] });
}
