"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, ChevronDown, User } from "lucide-react";
import { useT } from "@/components/providers/I18nProvider";
import { LanguageSwitch } from "./LanguageSwitch";
import type { NavCat } from "./CategoriesMenu";

export function MobileDrawer({ cats, more, signedIn }: { cats: NavCat[]; more: { href: string; label: string }[]; signedIn: boolean }) {
  const { m } = useT();
  const [open, setOpen] = useState(false);
  const [exp, setExp] = useState<string | null>(null);
  const path = usePathname();
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    panel.current?.querySelector<HTMLElement>("button, a")?.focus();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", esc);
    return () => { document.body.style.overflow = ""; document.removeEventListener("keydown", esc); };
  }, [open]);

  const main = [
    { href: "/", label: m.nav.home }, { href: "/products", label: m.nav.products }, { href: "/brands", label: m.nav.brands },
    { href: "/offers", label: m.nav.offers }, { href: "/membership", label: m.nav.vip }, { href: "/blogs", label: m.nav.blog },
    { href: "/about", label: m.nav.about }, { href: "/contact", label: m.nav.contact }, { href: "/booking", label: m.nav.booking },
  ];

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="grid size-10 place-items-center rounded-lg hover:bg-white/10 lg:hidden" aria-label={m.header.menu} aria-expanded={open}>
        <Menu className="size-6" />
      </button>
      {open && (
        <div className="fixed inset-0 z-[60] lg:hidden" role="dialog" aria-modal="true" aria-label={m.header.menu}>
          <div className="absolute inset-0 bg-navy-900/60 backdrop-blur-[2px]" onClick={() => setOpen(false)} />
          <div ref={panel} className="absolute inset-y-0 left-0 flex w-[86%] max-w-sm flex-col bg-white text-ink shadow-lift animate-fade-up">
            <div className="flex items-center justify-between bg-navy px-4 py-3 text-white">
              <Link href={signedIn ? "/account" : "/login"} onClick={() => setOpen(false)} className="flex items-center gap-2 font-semibold"><User className="size-5" />{signedIn ? m.header.account : m.header.signIn}</Link>
              <button type="button" onClick={() => setOpen(false)} aria-label={m.header.close} className="grid size-9 place-items-center rounded-lg hover:bg-white/10"><X className="size-5" /></button>
            </div>
            <nav className="flex-1 overflow-y-auto py-2" onClick={(e) => { if ((e.target as HTMLElement).closest("a")) setOpen(false); }}>
              <p className="px-4 pb-1 pt-2 text-xs font-bold uppercase tracking-wide text-muted">{m.header.categories}</p>
              {cats.map((c) => (
                <div key={c.slug} className="border-b border-line/70">
                  <div className="flex items-center">
                    <Link href={`/categories/${c.slug}`} className="flex-1 px-4 py-3 text-[15px] font-semibold">{c.name}</Link>
                    {c.children.length > 0 && (
                      <button type="button" onClick={() => setExp(exp === c.slug ? null : c.slug)} aria-expanded={exp === c.slug} aria-label={c.name} className="grid size-12 place-items-center text-muted">
                        <ChevronDown className={`size-5 transition ${exp === c.slug ? "rotate-180" : ""}`} />
                      </button>
                    )}
                  </div>
                  {exp === c.slug && (
                    <ul className="bg-soft pb-2">
                      {c.children.map((s) => (<li key={s.slug}><Link href={`/categories/${s.slug}`} className="block px-7 py-2.5 text-sm">{s.name}</Link></li>))}
                    </ul>
                  )}
                </div>
              ))}
              <p className="px-4 pb-1 pt-4 text-xs font-bold uppercase tracking-wide text-muted">{m.header.menu}</p>
              {[...main, ...more].map((l) => (
                <Link key={l.href} href={l.href} className={`block px-4 py-3 text-[15px] font-medium ${path === l.href ? "bg-gold/20 font-bold text-navy" : ""}`}>{l.label}</Link>
              ))}
            </nav>
            <div className="border-t border-line p-4"><LanguageSwitch dark={false} className="flex w-fit" /></div>
          </div>
        </div>
      )}
    </>
  );
}
