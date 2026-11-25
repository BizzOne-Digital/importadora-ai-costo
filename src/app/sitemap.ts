import type { MetadataRoute } from "next";
import { siteUrl } from "@/config/site";
import { connectDB, isDbConfigured } from "@/lib/db";
import { Product, Category, Brand } from "@/models/catalog";
import { BlogPost } from "@/models/content";

export const revalidate = 3600;

const STATIC = ["", "/products", "/brands", "/offers", "/membership", "/services", "/pricing", "/about", "/testimonials", "/faq", "/blogs", "/booking", "/team", "/contact", "/track-order", "/privacy-policy", "/terms-and-conditions", "/shipping-policy", "/returns-policy", "/membership-policy"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const out: MetadataRoute.Sitemap = STATIC.map((p) => ({ url: base + p, changeFrequency: "weekly", priority: p === "" ? 1 : 0.6 }));
  if (!isDbConfigured()) return out;
  try {
    await connectDB();
    const [products, cats, brands, posts] = await Promise.all([
      Product.find({ status: "published" }).select("slug updatedAt").lean(),
      Category.find({ visible: true }).select("slug updatedAt").lean(),
      Brand.find({ visible: true }).select("slug updatedAt").lean(),
      BlogPost.find({ status: "published" }).select("slug updatedAt").lean(),
    ]);
    out.push(
      ...products.map((p) => ({ url: `${base}/products/${p.slug}`, lastModified: p.updatedAt, priority: 0.8 })),
      ...cats.map((c) => ({ url: `${base}/categories/${c.slug}`, lastModified: c.updatedAt, priority: 0.7 })),
      ...brands.map((b) => ({ url: `${base}/brands/${b.slug}`, lastModified: b.updatedAt, priority: 0.5 })),
      ...posts.map((b) => ({ url: `${base}/blogs/${b.slug}`, lastModified: b.updatedAt, priority: 0.5 })),
    );
  } catch {}
  return out;
}
