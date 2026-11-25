import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Truck, ShieldCheck } from "lucide-react";
import { getT, fmt } from "@/lib/i18n";
import { formatMoney, safeImage, tr } from "@/lib/format";
import { siteUrl } from "@/config/site";
import { getProductBySlug } from "@/services/products";
import { getSettings } from "@/services/site";
import { getProductReviews } from "@/services/reviews";
import { ProductGallery } from "@/components/products/ProductGallery";
import { AddToCartControls } from "@/components/products/AddToCartControls";
import { ProductRail } from "@/components/products/ProductRail";
import { RecentlyViewed } from "@/components/products/RecentlyViewed";
import { ReviewsSection } from "@/components/products/ReviewsSection";
import { Stars } from "@/components/shared/Stars";
import { JsonLd, BreadcrumbJsonLd } from "@/components/shared/JsonLd";
import { Section } from "@/components/shared/Section";
import { getSessionUser } from "@/lib/auth";

type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const [{ slug }, { locale }] = await Promise.all([params, getT()]);
  const d = await getProductBySlug(slug);
  if (!d) return {};
  const p = d.product;
  const title = tr(p.seo?.title, locale) || tr(p.name, locale);
  const description = tr(p.seo?.description, locale) || tr(p.shortDescription, locale);
  const img = p.images?.[0] ? safeImage(p.images[0]) : undefined;
  return { title, description, alternates: { canonical: `/products/${slug}` }, openGraph: { title, description, images: img ? [img] : undefined } };
}

export default async function ProductPage({ params }: P) {
  const [{ slug }, { m, locale }, settings, user] = await Promise.all([params, getT(), getSettings(), getSessionUser()]);
  const d = await getProductBySlug(slug);
  if (!d) notFound();
  const p = d.product as unknown as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  const reviews = await getProductReviews(String(p._id));
  const name = tr(p.name, locale);
  const variantsStock = (p.variants ?? []).reduce((a: number, v: { stock: number }) => a + v.stock, 0);
  const stock = p.variants?.length ? variantsStock : p.stock;
  const purchasable = !p.inquiryOnly && p.priceCents != null;

  return (
    <div className="mx-auto max-w-[1440px] px-3 py-6 sm:px-5">
      <BreadcrumbJsonLd items={[{ name: m.common.home, href: "/" }, ...(p.category ? [{ name: tr(p.category.name, locale), href: `/categories/${p.category.slug}` }] : []), { name, href: `/products/${slug}` }]} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Product",
          name,
          sku: p.sku,
          image: (p.images ?? []).map((i: string) => siteUrl() + safeImage(i)),
          description: tr(p.shortDescription, locale),
          brand: p.brand ? { "@type": "Brand", name: p.brand.name } : undefined,
          // Real data only: price when set, rating only with approved reviews.
          ...(purchasable ? { offers: { "@type": "Offer", priceCurrency: "USD", price: (p.priceCents / 100).toFixed(2), availability: stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock", url: `${siteUrl()}/products/${slug}` } } : {}),
          ...(p.ratingCount > 0 ? { aggregateRating: { "@type": "AggregateRating", ratingValue: p.ratingAvg.toFixed(1), reviewCount: p.ratingCount } } : {}),
        }}
      />
      <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap gap-1 text-sm text-muted">
        <Link href="/" className="hover:underline">{m.common.home}</Link> /
        {p.category && <><Link href={`/categories/${p.category.slug}`} className="hover:underline">{tr(p.category.name, locale)}</Link> /</>}
        <span className="text-ink">{name}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr]">
        <ProductGallery images={(p.images ?? []).map((i: string) => safeImage(i))} alt={name} />
        <div>
          {p.brand && <Link href={`/brands/${p.brand.slug}`} className="text-sm font-bold uppercase tracking-wide text-navy-700 hover:underline">{p.brand.name}</Link>}
          <h1 className="mt-1 font-display text-2xl font-extrabold leading-tight sm:text-3xl">{name}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
            {p.ratingCount > 0 ? <a href="#reviews" className="flex items-center gap-1.5 hover:underline"><Stars value={p.ratingAvg} /> {p.ratingAvg.toFixed(1)} ({p.ratingCount} {m.product.reviews})</a> : <span>{m.product.noReviews}</span>}
            <span>{m.product.sku}: {p.sku}</span>
          </div>
          {tr(p.shortDescription, locale) && <p className="mt-4 leading-relaxed text-ink/80">{tr(p.shortDescription, locale)}</p>}

          {p.wholesaleTiers?.length > 0 && (
            <div className="mt-4 rounded-xl border border-gold/50 bg-cream p-4">
              <p className="text-sm font-bold text-navy">{m.product.wholesaleTiers}</p>
              <ul className="mt-2 grid grid-cols-2 gap-2 text-sm">
                {p.wholesaleTiers.map((t: { minQty: number; priceCents: number }) => (
                  <li key={t.minQty} className="rounded-lg bg-white px-3 py-2"><span className="text-muted">{fmt(m.product.fromQty, { n: t.minQty })}</span><br /><strong>{formatMoney(t.priceCents, locale)}</strong></li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-5">
            <AddToCartControls p={p as never} whatsapp={settings.contact.whatsapp} />
          </div>
          <ul className="mt-5 space-y-2 rounded-xl bg-soft p-4 text-sm">
            <li className="flex gap-2"><Truck className="size-5 shrink-0 text-navy" aria-hidden />{m.product.delivery}</li>
            <li className="flex gap-2"><ShieldCheck className="size-5 shrink-0 text-navy" aria-hidden />{m.home.benefits.secure}</li>
          </ul>
        </div>
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-3">
        {[["description", m.product.description], ["specifications", m.product.specifications], ["usage", m.product.usage]].map(([k, label]) =>
          tr(p[k], locale) ? (
            <section key={k} className="rounded-2xl border border-line bg-white p-6 shadow-card">
              <h2 className="font-display text-lg font-extrabold text-navy">{label}</h2>
              <div className="prose-iac mt-2 whitespace-pre-line text-sm">{tr(p[k], locale)}</div>
            </section>
          ) : null,
        )}
      </div>

      {d.bundle.length > 0 && <Section title={m.product.boughtTogether} className="!px-0"><ProductRail products={d.bundle} /></Section>}
      {d.related.length > 0 && <Section title={m.product.related} className="!px-0"><ProductRail products={d.related} scroll /></Section>}

      <ReviewsSection productId={String(p._id)} reviews={reviews} signedIn={!!user} />
      <RecentlyViewed current={{ id: String(p._id), slug, name: p.name, image: safeImage(p.images?.[0]), priceCents: purchasable ? p.priceCents : null }} />
    </div>
  );
}
