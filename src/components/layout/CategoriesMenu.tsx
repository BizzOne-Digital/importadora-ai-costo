"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Menu, ChevronDown, ChevronRight } from "lucide-react";
import { useT } from "@/components/providers/I18nProvider";

export type NavCat = { slug: string; name: string; children: { slug: string; name: string }[] };

/** Desktop mega menu: root categories on the left, subcategories of the hovered root on the right. */
export function CategoriesMenu({ cats }: { cats: NavCat[] }) {
  const { m } = useT();
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, []);

  const current = cats[hover];
  return (
    <div ref={ref} className="relative hidden lg:block" onMouseLeave={() => setOpen(false)}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        onMouseEnter={() => setOpen(true)}
        aria-expanded={open}
        aria-haspopup="true"
        className="flex items-center gap-2.5 rounded-lg px-3 py-2 font-semibold hover:bg-white/10"
      >
        <Menu className="size-6" aria-hidden />
        {m.header.categories}
        <ChevronDown className={`size-4 transition ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>
      {open && (
        <div className="absolute left-0 top-full z-50 pt-2">
          <div className="flex w-[680px] overflow-hidden rounded-xl border border-line bg-white text-ink shadow-lift animate-fade-up">
            <ul className="w-64 border-r border-line bg-soft py-2">
              {cats.map((c, i) => (
                <li key={c.slug}>
                  <Link
                    href={`/categories/${c.slug}`}
                    onMouseEnter={() => setHover(i)}
                    onFocus={() => setHover(i)}
                    onClick={() => setOpen(false)}
                    className={`flex items-center justify-between px-4 py-2 text-sm font-semibold ${hover === i ? "bg-white text-navy" : "hover:bg-white"}`}
                  >
                    {c.name}
                    <ChevronRight className="size-4 text-muted" aria-hidden />
                  </Link>
                </li>
              ))}
              <li><Link href="/products" onClick={() => setOpen(false)} className="block px-4 py-2 text-sm font-bold text-navy hover:underline">{m.nav.allCategories}</Link></li>
            </ul>
            <div className="flex-1 p-5">
              {current && (
                <>
                  <Link href={`/categories/${current.slug}`} onClick={() => setOpen(false)} className="font-display text-lg font-extrabold text-navy hover:underline">{current.name}</Link>
                  <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1">
                    {current.children.map((s) => (
                      <li key={s.slug}><Link href={`/categories/${s.slug}`} onClick={() => setOpen(false)} className="block rounded px-2 py-1.5 text-sm text-ink/80 hover:bg-soft hover:text-navy">{s.name}</Link></li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
