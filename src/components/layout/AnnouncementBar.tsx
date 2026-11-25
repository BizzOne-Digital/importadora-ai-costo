"use client";
import { useEffect, useState } from "react";
import { Truck, ShieldCheck, Tag, Headphones } from "lucide-react";

const ICONS = [Truck, ShieldCheck, Tag, Headphones];

export function AnnouncementBar({ items }: { items: string[] }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setI((v) => (v + 1) % items.length), 3500);
    return () => clearInterval(id);
  }, [items.length]);

  return (
    <div className="gold-gradient text-navy" role="region" aria-label="Anuncios">
      {/* Desktop: all items */}
      <ul className="mx-auto hidden max-w-[1440px] items-center justify-around px-4 py-1.5 text-sm font-bold md:flex">
        {items.map((t, k) => {
          const Icon = ICONS[k % ICONS.length];
          return (
            <li key={t} className="flex items-center gap-2">
              <Icon className="size-5" aria-hidden strokeWidth={2.2} />
              {t}
            </li>
          );
        })}
      </ul>
      {/* Mobile: rotating */}
      <div className="flex h-8 items-center justify-center text-[13px] font-bold md:hidden" aria-live="polite">
        {items.map((t, k) => {
          const Icon = ICONS[k % ICONS.length];
          return (
            <span key={t} className={`items-center gap-2 animate-fade-up ${k === i ? "flex" : "hidden"}`}>
              <Icon className="size-4" aria-hidden />
              {t}
            </span>
          );
        })}
      </div>
    </div>
  );
}
