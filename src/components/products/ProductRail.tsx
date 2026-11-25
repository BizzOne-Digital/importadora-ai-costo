"use client";
import { useState } from "react";
import dynamic from "next/dynamic";
import type { ProductCard as Card } from "@/services/products";
import { ProductCard } from "./ProductCard";

const QuickView = dynamic(() => import("./QuickView").then((m) => m.QuickView), { ssr: false });

/** Grid (6/4/3/2 columns) or horizontal snap-scroll row of product cards, with lazy quick view. */
export function ProductRail({ products, badge, scroll, empty }: { products: Card[]; badge?: string; scroll?: boolean; empty?: string }) {
  const [qv, setQv] = useState<string | null>(null);
  if (!products.length) return empty ? <p className="rounded-2xl border border-dashed border-line bg-soft p-8 text-center text-muted">{empty}</p> : null;
  return (
    <>
      {scroll ? (
        <ul className="no-scrollbar -mx-3 flex snap-x snap-mandatory gap-3 overflow-x-auto px-3 pb-2 sm:-mx-5 sm:px-5">
          {products.map((p) => (
            <li key={p._id} className="w-[46%] shrink-0 snap-start sm:w-[31%] md:w-[23%] xl:w-[15.6%]">
              <ProductCard p={p} badge={badge} onQuickView={setQv} />
            </li>
          ))}
        </ul>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
          {products.map((p, k) => (
            <li key={p._id}><ProductCard p={p} badge={badge} priority={k < 2} onQuickView={setQv} /></li>
          ))}
        </ul>
      )}
      {qv && <QuickView slug={qv} onClose={() => setQv(null)} />}
    </>
  );
}
