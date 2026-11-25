import type { Metadata } from "next";
import { Suspense } from "react";
import { getT } from "@/lib/i18n";
import { CatalogView, type SP } from "@/components/products/CatalogView";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getT();
  return { title: m.catalog.title, alternates: { canonical: "/products" } };
}

export default async function ProductsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const [{ m }, sp] = await Promise.all([getT(), searchParams]);
  return (
    <Suspense>
      <CatalogView title={m.catalog.title} sp={sp} basePath="/products" />
    </Suspense>
  );
}
