"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import { useT } from "@/components/providers/I18nProvider";
import { useStore } from "@/components/providers/StoreProvider";
import type { ProductCard } from "@/services/products";
import { ProductRail } from "./ProductRail";

export function WishlistView() {
  const { m } = useT();
  const { wishlist, ready } = useStore();
  const [items, setItems] = useState<ProductCard[] | null>(null);
  const key = wishlist.join(",");

  useEffect(() => {
    if (!ready || !key) return;
    fetch(`/api/wishlist?ids=${key}`).then((r) => r.json()).then((d) => setItems(d.products ?? [])).catch(() => setItems([]));
  }, [key, ready]);

  const list = !key ? [] : items;
  if (ready && !list) return <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-6">{Array.from({ length: 6 }, (_, i) => <div key={i} className="aspect-[3/4] animate-pulse rounded-xl bg-soft" />)}</div>;
  // keep cards in sync immediately when an item is removed
  if (!list) return null;
  const visible = list.filter((p) => wishlist.includes(p._id));
  if (!visible.length) {
    return (
      <div className="py-16 text-center">
        <Heart className="mx-auto size-14 text-line" aria-hidden />
        <p className="mt-3 text-muted">{m.product.wishlistEmpty}</p>
        <Link href="/products" className="gold-gradient mt-6 inline-flex rounded-lg px-6 py-3 font-bold text-navy">{m.cart.continue}</Link>
      </div>
    );
  }
  return <ProductRail products={visible} />;
}
