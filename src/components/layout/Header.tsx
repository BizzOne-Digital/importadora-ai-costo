import Link from "next/link";
import { ChevronDown, Crown, Home, MessageCircle, CalendarDays, Tag } from "lucide-react";
import { getT } from "@/lib/i18n";
import { getSessionUser } from "@/lib/auth";
import { getCategoryTree, getBrands, getSettings } from "@/services/site";
import { tr } from "@/lib/format";
import { Logo } from "@/components/shared/Logo";
import { AnnouncementBar } from "./AnnouncementBar";
import { SearchBox } from "./SearchBox";
import { HeaderActions } from "./HeaderActions";
import { CategoriesMenu } from "./CategoriesMenu";
import { MobileDrawer } from "./MobileDrawer";
import { NavLink } from "./NavLink";

export async function Header() {
  const [{ locale, m }, user, tree, brands, settings] = await Promise.all([getT(), getSessionUser(), getCategoryTree(), getBrands(), getSettings()]);
  const cats = tree.map((c) => ({
    slug: c.slug,
    name: tr(c.name, locale),
    children: c.children.map((s: { slug: string; name: { es: string; en?: string } }) => ({ slug: s.slug, name: tr(s.name, locale) })),
  }));
  const brandLinks = brands.slice(0, 16).map((b) => ({ slug: b.slug, name: b.name }));
  const more = [
    { href: "/faq", label: m.nav.faq },
    { href: "/testimonials", label: m.nav.testimonials },
    { href: "/team", label: m.nav.team },
    { href: "/pricing", label: m.nav.pricing },
    { href: "/services", label: m.nav.services },
  ];

  return (
    <>
      <AnnouncementBar items={m.announce} />
      <header className="sticky top-0 z-40 shadow-[0_2px_10px_rgb(3_19_47/0.25)]">
        <div className="bg-navy text-white">
          <div className="mx-auto flex max-w-[1440px] items-center gap-3 px-3 py-2.5 sm:px-5 lg:gap-6">
            <MobileDrawer cats={cats} more={more} signedIn={!!user} />
            <Link href="/" aria-label="Importadora Al Costo — Inicio" className="shrink-0">
              <Logo src={settings.logo} className="aspect-[3/2] w-[78px] overflow-hidden rounded-md ring-1 ring-white/20 sm:w-[96px]" priority sizes="96px" />
            </Link>
            <CategoriesMenu cats={cats} />
            <div className="hidden min-w-0 flex-1 md:block">
              <SearchBox />
            </div>
            <HeaderActions user={user ? { name: user.name } : null} />
          </div>
          <div className="px-3 pb-2.5 md:hidden">
            <SearchBox />
          </div>
        </div>

        <nav aria-label="Principal" className="hidden border-b border-line bg-white lg:block">
          <ul className="mx-auto flex max-w-[1440px] items-center justify-between px-5 text-[15px] font-semibold text-ink">
            <li><NavLink href="/" exact><Home className="size-4" aria-hidden />{m.nav.home}</NavLink></li>
            <li><NavLink href="/products">{m.nav.products}</NavLink></li>
            <li className="group relative">
              <NavLink href="/brands">
                {m.nav.brands}
                <ChevronDown className="size-4 transition group-hover:rotate-180" aria-hidden />
              </NavLink>
              {brandLinks.length > 0 && (
                <div className="invisible absolute left-0 top-full z-50 w-[520px] rounded-b-xl border border-line bg-white p-4 opacity-0 shadow-lift transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                  <ul className="grid grid-cols-3 gap-1">
                    {brandLinks.map((b) => (
                      <li key={b.slug}><Link href={`/brands/${b.slug}`} className="block rounded-md px-2 py-1.5 text-sm font-medium hover:bg-soft hover:text-navy">{b.name}</Link></li>
                    ))}
                  </ul>
                  <Link href="/brands" className="mt-3 inline-block text-sm font-bold text-navy hover:underline">{m.nav.allBrands} →</Link>
                </div>
              )}
            </li>
            <li><NavLink href="/offers"><Tag className="size-4 text-promo" aria-hidden />{m.nav.offers}</NavLink></li>
            <li><NavLink href="/membership"><Crown className="size-4 text-gold" aria-hidden />{m.nav.vip}</NavLink></li>
            <li className="group relative">
              <NavLink href="/services">
                {m.nav.services}
                <ChevronDown className="size-4 transition group-hover:rotate-180" aria-hidden />
              </NavLink>
              <div className="invisible absolute left-0 top-full z-50 w-56 rounded-b-xl border border-line bg-white p-2 opacity-0 shadow-lift transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                {more.map((l) => (
                  <Link key={l.href} href={l.href} className="block rounded-md px-3 py-2 text-sm font-medium hover:bg-soft hover:text-navy">{l.label}</Link>
                ))}
              </div>
            </li>
            <li><NavLink href="/blogs">{m.nav.blog}</NavLink></li>
            <li><NavLink href="/about">{m.nav.about}</NavLink></li>
            <li><NavLink href="/contact"><MessageCircle className="size-4" aria-hidden />{m.nav.contact}</NavLink></li>
            <li><NavLink href="/booking"><CalendarDays className="size-4" aria-hidden />{m.nav.booking}</NavLink></li>
          </ul>
        </nav>
      </header>
    </>
  );
}
