import type { Metadata } from "next";
import { getT } from "@/lib/i18n";
import { WishlistView } from "@/components/products/WishlistView";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getT();
  return { title: m.header.favorites, robots: { index: false } };
}

export default async function WishlistPage() {
  const { m } = await getT();
  return (
    <div className="mx-auto max-w-[1440px] px-3 py-8 sm:px-5">
      <h1 className="mb-6 font-display text-3xl font-extrabold">{m.header.favorites}</h1>
      <WishlistView />
    </div>
  );
}
