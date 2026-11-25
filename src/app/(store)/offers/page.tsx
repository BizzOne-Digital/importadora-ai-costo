import type { Metadata } from "next";
import { Suspense } from "react";
import { Zap } from "lucide-react";
import { getT } from "@/lib/i18n";
import { tr } from "@/lib/format";
import { getActiveFlashSale } from "@/services/site";
import { Countdown } from "@/components/home/Countdown";
import { ProductRail } from "@/components/products/ProductRail";
import { CatalogView, type SP } from "@/components/products/CatalogView";
import type { ProductCard } from "@/services/products";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getT();
  return { title: m.nav.offers, alternates: { canonical: "/offers" } };
}

type FlashItem = { product: ProductCard | null; salePriceCents: number };

export default async function OffersPage({ searchParams }: { searchParams: Promise<SP> }) {
  const [{ m, locale }, sp, flash] = await Promise.all([getT(), searchParams, getActiveFlashSale()]);
  const live = flash && new Date(flash.endsAt) > new Date();
  // Show flash price on the card; the server enforces it (and its expiry) again at checkout.
  const items = live
    ? (flash.items as unknown as FlashItem[])
        .filter((i) => i.product)
        .map((i) => ({ ...i.product!, compareAtCents: i.product!.priceCents, priceCents: i.salePriceCents, stock: i.product!.stock }))
    : [];
  return (
    <>
      {live && (
        <section className="promo-gradient text-white">
          <div className="mx-auto max-w-[1440px] px-3 py-8 sm:px-5">
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h1 className="flex items-center gap-2 font-display text-3xl font-extrabold italic"><Zap className="size-8 fill-gold text-gold" aria-hidden />{tr(flash.title, locale) || m.home.flashTitle}</h1>
                {tr(flash.subtitle, locale) && <p className="mt-1 text-white/85">{tr(flash.subtitle, locale)}</p>}
              </div>
              <Countdown endsAt={String(flash.endsAt)} />
            </div>
            <div className="mt-6 rounded-2xl bg-white/10 p-3"><ProductRail products={items} /></div>
          </div>
        </section>
      )}
      <Suspense>
        <CatalogView title={m.nav.offers} sp={sp} basePath="/offers" fixed={{ onSale: true }} />
      </Suspense>
    </>
  );
}
