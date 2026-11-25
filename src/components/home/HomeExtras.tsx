import Image from "next/image";
import Link from "next/link";
import {
  BadgePercent, LayoutGrid, Truck, Headphones, Sparkles, Store, Rocket, Users, Search, ShoppingCart, ShieldCheck, PackageCheck,
  MapPin, Clock, Phone, CalendarDays, ChevronRight, ArrowRight,
} from "lucide-react";
import type { Messages } from "@/lib/i18n";
import { tr, whatsappLink, type Locale } from "@/lib/format";
import { IMG } from "@/config/images";
import { WhatsAppIcon } from "@/components/shared/BrandIcons";
import { FaqList } from "@/components/shared/FaqList";

type L = { m: Messages; locale: Locale };
type Cat = { slug: string; name: { es: string; en?: string }; image?: string; children: { slug: string; name: { es: string; en?: string } }[] };

const WHY_ICONS = [BadgePercent, LayoutGrid, Truck, Headphones];
const FOR_ICONS = [Sparkles, Store, Rocket, Users];
const HOW_ICONS = [Search, ShoppingCart, ShieldCheck, PackageCheck];
const NAIL_LINES = ["esmaltes-y-geles", "sistema-acrilico", "preparadores-y-tratamientos", "equipos-electricos", "herramientas-y-consumibles", "decoracion-nail-art"];

/* ---------- Why choose us ---------- */
export function WhyUs({ m }: L) {
  return (
    <section className="bg-cream py-12" data-reveal>
      <div className="mx-auto max-w-[1440px] px-3 sm:px-5">
        <h2 className="text-center font-display text-2xl font-extrabold text-navy sm:text-3xl">{m.home2.whyTitle}</h2>
        <p className="mt-2 text-center font-display text-lg font-bold italic text-promo">{m.home.slogan}</p>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {m.home2.why.map(([title, text], i) => {
            const Icon = WHY_ICONS[i];
            return (
              <li key={title} className="group rounded-2xl border border-gold/30 bg-white p-6 text-center shadow-card transition hover:-translate-y-1 hover:shadow-lift">
                <span className="navy-gradient mx-auto grid size-16 place-items-center rounded-2xl text-gold transition group-hover:scale-105"><Icon className="size-8" aria-hidden /></span>
                <h3 className="mt-4 font-display text-lg font-extrabold text-ink">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{text}</p>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/* ---------- Nail lines with subcategory chips (real taxonomy) ---------- */
export function NailLines({ m, locale, tree }: L & { tree: Cat[] }) {
  const lines = NAIL_LINES.map((s) => tree.find((c) => c.slug === s)).filter(Boolean) as Cat[];
  if (!lines.length) return null;
  return (
    <section className="mx-auto max-w-[1440px] px-3 py-10 sm:px-5" data-reveal>
      <div className="mb-6">
        <h2 className="font-display text-xl font-extrabold sm:text-2xl">{m.home2.linesTitle}</h2>
        <p className="mt-1 text-muted">{m.home2.linesSub}</p>
      </div>
      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {lines.map((c) => (
          <li key={c.slug} className="flex overflow-hidden rounded-2xl border border-line bg-white shadow-card transition hover:shadow-lift">
            <Link href={`/categories/${c.slug}`} className="relative w-32 shrink-0 bg-soft sm:w-40" aria-label={tr(c.name, locale)}>
              <Image src={c.image || IMG.categories[c.slug] || "/images/placeholders/product.svg"} alt="" fill sizes="160px" className="object-cover transition duration-500 hover:scale-105" />
            </Link>
            <div className="flex min-w-0 flex-1 flex-col p-4">
              <h3 className="font-display text-lg font-extrabold text-navy"><Link href={`/categories/${c.slug}`} className="hover:underline">{tr(c.name, locale)}</Link></h3>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {c.children.slice(0, 6).map((s) => (
                  <li key={s.slug}><Link href={`/categories/${s.slug}`} className="block rounded-full bg-soft px-2.5 py-1 text-xs font-semibold text-ink/80 transition hover:bg-gold/30 hover:text-navy">{tr(s.name, locale)}</Link></li>
                ))}
              </ul>
              <Link href={`/categories/${c.slug}`} className="mt-auto inline-flex items-center gap-1 pt-3 text-sm font-bold text-promo hover:gap-2">{m.home2.viewCategory}<ChevronRight className="size-4" aria-hidden /></Link>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ---------- Who it's for ---------- */
export function ForWhom({ m }: L) {
  return (
    <section className="mx-auto max-w-[1440px] px-3 py-10 sm:px-5" data-reveal>
      <h2 className="mb-6 font-display text-xl font-extrabold sm:text-2xl">{m.home2.forTitle}</h2>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {m.home2.for.map(([title, text, href], i) => {
          const Icon = FOR_ICONS[i];
          return (
            <li key={title}>
              <Link href={href} className="group flex h-full flex-col rounded-2xl border border-line bg-white p-5 shadow-card transition hover:-translate-y-1 hover:border-gold hover:shadow-lift">
                <span className="grid size-12 place-items-center rounded-xl bg-gold/20 text-navy"><Icon className="size-6" aria-hidden /></span>
                <h3 className="mt-3 font-display text-lg font-extrabold">{title}</h3>
                <p className="mt-1 flex-1 text-sm text-muted">{text}</p>
                <ArrowRight className="mt-3 size-5 text-promo transition group-hover:translate-x-1" aria-hidden />
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* ---------- How to buy ---------- */
export function HowToBuy({ m }: L) {
  return (
    <section className="navy-gradient py-12 text-white" data-reveal>
      <div className="mx-auto max-w-[1440px] px-3 sm:px-5">
        <h2 className="text-center font-display text-2xl font-extrabold sm:text-3xl"><span className="gold-text">{m.home2.howTitle}</span></h2>
        <ol className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {m.home2.how.map(([title, text], i) => {
            const Icon = HOW_ICONS[i];
            return (
              <li key={title} className="relative rounded-2xl border border-white/10 bg-white/5 p-6 text-center">
                <span className="absolute -top-3 left-1/2 grid size-7 -translate-x-1/2 place-items-center rounded-full bg-gold text-sm font-extrabold text-navy">{i + 1}</span>
                <Icon className="mx-auto mt-2 size-9 text-gold" aria-hidden />
                <h3 className="mt-3 font-display text-lg font-extrabold">{title}</h3>
                <p className="mt-1 text-sm text-white/75">{text}</p>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

/* ---------- Visit the store ---------- */
export function VisitStore({ m, locale, address, hours, phone, whatsapp, waMessage }: L & { address: string; hours: string; phone: string; whatsapp: string; waMessage: string }) {
  const map = `https://www.google.com/maps?q=${encodeURIComponent(address)}&output=embed`;
  return (
    <section className="mx-auto max-w-[1440px] px-3 py-10 sm:px-5" data-reveal>
      <div className="grid overflow-hidden rounded-3xl border border-line bg-white shadow-card lg:grid-cols-2">
        <div className="p-6 sm:p-10">
          <h2 className="font-display text-2xl font-extrabold text-navy sm:text-3xl">{m.home2.visitTitle}</h2>
          <p className="mt-2 text-muted">{m.home2.visitText}</p>
          <ul className="mt-6 space-y-4">
            <li className="flex gap-3"><MapPin className="size-5 shrink-0 text-promo" aria-hidden /><span>{address}</span></li>
            <li className="flex gap-3"><Clock className="size-5 shrink-0 text-promo" aria-hidden /><span>{hours}</span></li>
            <li className="flex gap-3"><Phone className="size-5 shrink-0 text-promo" aria-hidden /><a href={`tel:${phone}`} className="hover:underline">{phone}</a></li>
          </ul>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/booking" className="inline-flex h-12 items-center gap-2 rounded-lg bg-navy px-5 font-bold text-white transition hover:bg-navy-700"><CalendarDays className="size-5" aria-hidden />{m.home2.bookVisit}</Link>
            {whatsapp && (
              <a href={whatsappLink(whatsapp, waMessage)} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 items-center gap-2 rounded-lg bg-wa px-5 font-bold text-white transition hover:brightness-110"><WhatsAppIcon className="size-5" />{m.home.ctaWhatsapp}</a>
            )}
          </div>
        </div>
        <iframe title={m.home2.visitTitle} src={map} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="h-72 w-full border-0 lg:h-full lg:min-h-[380px]" lang={locale} />
      </div>
    </section>
  );
}

/* ---------- FAQ teaser ---------- */
export function FaqTeaser({ m, locale, faqs }: L & { faqs: { _id: string; question: { es: string; en?: string }; answer: { es: string; en?: string } }[] }) {
  if (!faqs.length) return null;
  return (
    <section className="mx-auto max-w-[1000px] px-3 py-10 sm:px-5" data-reveal>
      <div className="mb-5 flex items-end justify-between gap-3">
        <h2 className="font-display text-xl font-extrabold sm:text-2xl">{m.home2.faqTitle}</h2>
        <Link href="/faq" className="flex items-center gap-1 text-sm font-bold text-navy-700 hover:underline">{m.home2.faqCta}<ChevronRight className="size-4" aria-hidden /></Link>
      </div>
      <FaqList faqs={faqs.slice(0, 4)} locale={locale} />
    </section>
  );
}

/* ---------- Best-sellers empty state: category shortcuts instead of an empty box ---------- */
export function BestSellersEmpty({ m, locale, tree }: L & { tree: Cat[] }) {
  return (
    <div className="rounded-2xl border border-dashed border-gold/60 bg-cream p-6 text-center sm:p-8">
      <p className="font-display text-lg font-extrabold text-navy">{m.home2.bestEmptyTitle}</p>
      <p className="mt-1 text-sm text-muted">{m.home2.bestEmptyText}</p>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {tree.slice(0, 8).map((c) => (
          <Link key={c.slug} href={`/categories/${c.slug}`} className="rounded-full border border-line bg-white px-3.5 py-1.5 text-sm font-semibold transition hover:border-gold hover:bg-gold/20">{tr(c.name, locale)}</Link>
        ))}
      </div>
    </div>
  );
}
