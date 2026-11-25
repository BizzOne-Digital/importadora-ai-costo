"use client";
import { useEffect, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { useT } from "@/components/providers/I18nProvider";
import { formatMoney, tr } from "@/lib/format";
import { readLocal, useLocalStorage, writeLocal } from "@/lib/useLocalStorage";

type Item = { id: string; slug: string; name: { es: string; en?: string }; image: string; priceCents: number | null };
const KEY = "iac_recent_v1";

const parse = (raw: string | null): Item[] => {
  try {
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

/** Records the current product locally and lists previously viewed ones (no server calls). */
export function RecentlyViewed({ current }: { current: Item }) {
  const { m, locale } = useT();
  const [raw] = useLocalStorage(KEY);
  const items = useMemo(() => parse(raw).filter((x) => x.id !== current.id).slice(0, 8), [raw, current.id]);

  useEffect(() => {
    const list = parse(readLocal(KEY));
    writeLocal(KEY, JSON.stringify([current, ...list.filter((x) => x.id !== current.id)].slice(0, 12)));
    // record once per product
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current.id]);

  if (!items.length) return null;
  return (
    <section className="mt-10">
      <h2 className="mb-4 font-display text-xl font-extrabold">{m.product.recentlyViewed}</h2>
      <ul className="no-scrollbar flex gap-3 overflow-x-auto pb-2">
        {items.map((x) => (
          <li key={x.id} className="w-36 shrink-0">
            <Link href={`/products/${x.slug}`} className="block rounded-xl border border-line bg-white p-2 hover:shadow-card">
              <span className="relative block aspect-square overflow-hidden rounded-lg bg-soft"><Image src={x.image} alt="" fill sizes="144px" className="object-contain p-1" /></span>
              <span className="mt-1.5 line-clamp-2 block text-xs font-semibold">{tr(x.name, locale)}</span>
              {x.priceCents != null && <span className="text-sm font-bold text-navy">{formatMoney(x.priceCents, locale)}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
