import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getT } from "@/lib/i18n";
import { tr } from "@/lib/format";
import { getBrands } from "@/services/site";
import { CatalogView, type SP } from "@/components/products/CatalogView";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const b = (await getBrands()).find((x) => x.slug === slug);
  return b ? { title: b.name, alternates: { canonical: `/brands/${slug}` } } : {};
}

export default async function BrandPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<SP> }) {
  const [{ slug }, sp, { locale }] = await Promise.all([params, searchParams, getT()]);
  const b = (await getBrands()).find((x) => x.slug === slug);
  if (!b) notFound();
  return <Suspense><CatalogView title={b.name} intro={tr(b.description, locale)} sp={sp} basePath={`/brands/${slug}`} fixed={{ brand: slug }} /></Suspense>;
}
