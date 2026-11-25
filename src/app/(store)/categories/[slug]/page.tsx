import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getT } from "@/lib/i18n";
import { tr } from "@/lib/format";
import { getCategoryTree } from "@/services/site";
import { CatalogView, type SP } from "@/components/products/CatalogView";
import { BreadcrumbJsonLd } from "@/components/shared/JsonLd";

async function findCategory(slug: string) {
  const tree = await getCategoryTree();
  for (const root of tree) {
    if (root.slug === slug) return { cat: root, parent: null };
    const child = root.children.find((c: { slug: string }) => c.slug === slug);
    if (child) return { cat: child, parent: root };
  }
  return null;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const [{ slug }, { locale }] = await Promise.all([params, getT()]);
  const f = await findCategory(slug);
  if (!f) return {};
  return { title: tr(f.cat.name, locale), alternates: { canonical: `/categories/${slug}` } };
}

export default async function CategoryPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<SP> }) {
  const [{ slug }, sp, { locale, m }] = await Promise.all([params, searchParams, getT()]);
  const f = await findCategory(slug);
  if (!f) notFound();
  const fixed = f.parent ? { category: f.parent.slug, subcategory: slug } : { category: slug };
  return (
    <>
      <BreadcrumbJsonLd items={[{ name: m.common.home, href: "/" }, ...(f.parent ? [{ name: tr(f.parent.name, locale), href: `/categories/${f.parent.slug}` }] : []), { name: tr(f.cat.name, locale), href: `/categories/${slug}` }]} />
      <Suspense><CatalogView title={tr(f.cat.name, locale)} sp={sp} basePath={`/categories/${slug}`} fixed={fixed} /></Suspense>
    </>
  );
}
