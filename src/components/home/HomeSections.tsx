import Image from "next/image";
import Link from "next/link";
import { CreditCard, QrCode, Truck, BadgePercent, Star, Lock, Crown, Check, Zap, ChevronRight, Quote, CheckCircle2, BadgeCheck } from "lucide-react";
import type { Messages } from "@/lib/i18n";
import { formatMoney, tr, type Locale } from "@/lib/format";
import { IMG } from "@/config/images";
import { Countdown } from "./Countdown";
import { VipSubscribe } from "@/components/forms/VipSubscribe";
import { Stars } from "@/components/shared/Stars";

type L = { m: Messages; locale: Locale };

/* ---------- Benefits strip: only advertise configured payment methods ---------- */
export function BenefitsStrip({ m, card, qr }: L & { card: boolean; qr: boolean }) {
  const items = [
    card && { Icon: CreditCard, label: m.home.benefits.card },
    qr && { Icon: QrCode, label: m.home.benefits.qr, note: m.home.benefits.qrNote },
    { Icon: Truck, label: m.home.benefits.shipping },
    { Icon: BadgePercent, label: m.home.benefits.offers },
    { Icon: Star, label: m.home.benefits.brands },
    { Icon: Lock, label: m.home.benefits.secure },
  ].filter(Boolean) as { Icon: typeof Truck; label: string; note?: string }[];
  return (
    <div className="border-b border-line bg-soft">
      <ul className="no-scrollbar mx-auto flex max-w-[1440px] snap-x gap-2 overflow-x-auto px-3 py-3 sm:px-5 lg:justify-center lg:gap-0 lg:divide-x lg:divide-line">
        {items.map(({ Icon, label, note }) => (
          <li key={label} className="flex min-w-[150px] shrink-0 snap-start items-center gap-3 px-3 lg:min-w-0 lg:flex-1 lg:justify-center lg:px-5">
            <Icon className="size-8 shrink-0 text-navy" strokeWidth={1.6} aria-hidden />
            <span className="text-[13px] font-semibold leading-tight text-ink">
              {label}
              {note && <span className="block text-[11px] font-normal text-muted">{note}</span>}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------- VIP banner (inactive until owner approves) ---------- */
export function VipBanner({ m, locale, priceCents, active, signedIn, terms }: L & { priceCents: number | null; active: boolean; signedIn: boolean; terms?: string[] }) {
  return (
    <div className="navy-gradient group relative flex flex-col gap-4 overflow-hidden rounded-2xl border border-gold/40 p-5 text-white shadow-card transition hover:shadow-lift sm:flex-row sm:items-center sm:gap-6 sm:p-6">
      <div className="flex items-center gap-4">
        <span className="grid size-14 shrink-0 place-items-center rounded-full border-2 border-gold text-gold"><Crown className="size-7" aria-hidden /></span>
        <div>
          <p className="font-display text-3xl font-extrabold italic leading-none"><span className="gold-text">{m.home.vipTitle}</span></p>
          <p className="mt-1 text-sm italic text-white/80">{m.home.vipSub}</p>
        </div>
      </div>
      {priceCents != null && (
        <p className="text-sm leading-tight text-white/85 sm:border-l sm:border-white/15 sm:pl-6">
          {m.home.vipPrice}
          <span className="block font-display text-3xl font-extrabold text-white">{formatMoney(priceCents, locale).replace(/[.,]00$/, "").replace(/\s/g, "")}{m.home.vipPer}</span>
        </p>
      )}
      <ul className="space-y-1 text-sm">
        {m.home.vipBenefits.map((b) => (
          <li key={b} className="flex items-center gap-2"><Check className="size-4 text-gold" aria-hidden />{b}</li>
        ))}
      </ul>
      <div className="flex flex-col items-start gap-2 sm:ml-auto sm:items-end">
        <VipSubscribe active={active} signedIn={signedIn} terms={terms} label={m.vip.subscribe} />
        <Link href="/membership" className="text-xs font-semibold text-white/80 underline hover:text-gold">{m.common.viewMore}</Link>
      </div>
    </div>
  );
}

/* ---------- Flash sale banner: real campaign only ---------- */
export function FlashBanner({ m, endsAt }: L & { endsAt: string }) {
  return (
    <Link href="/offers" className="promo-gradient group flex flex-col items-center justify-between gap-3 rounded-2xl p-5 text-white shadow-card transition hover:shadow-lift sm:flex-row sm:p-6 lg:flex-col xl:flex-row">
      <div className="flex items-center gap-2">
        <p className="font-display text-2xl font-extrabold italic leading-none sm:text-3xl">{m.home.flashTitle}</p>
        <Zap className="size-10 fill-gold text-gold" aria-hidden />
      </div>
      <Countdown endsAt={endsAt} />
    </Link>
  );
}

/* ---------- Category grid ---------- */
export function CategoryGrid({ locale, cats }: L & { cats: { slug: string; name: { es: string; en?: string }; image?: string }[] }) {
  return (
    <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-11">
      {cats.map((c) => (
        <li key={c.slug}>
          <Link href={`/categories/${c.slug}`} className="group flex flex-col items-center gap-2 text-center">
            <span className="relative aspect-square w-full overflow-hidden rounded-full border-4 border-white bg-soft shadow-card ring-1 ring-line transition group-hover:ring-2 group-hover:ring-gold">
              <Image src={c.image || IMG.categories[c.slug] || "/images/placeholders/product.svg"} alt="" fill sizes="(max-width: 640px) 30vw, 120px" className="object-cover transition duration-500 group-hover:scale-110" />
            </span>
            <span className="text-[13px] font-semibold leading-tight text-ink group-hover:text-navy-700">{tr(c.name, locale)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/* ---------- Three promotional banners ---------- */
export function PromoTrio({ banners }: { banners: { title: string; subtitle: string; cta: string; href: string; image: string; tone: string }[] }) {
  const tone: Record<string, string> = { navy: "from-navy-900/95 via-navy/80", red: "from-promo-700/95 via-promo/80", cream: "from-navy/90 via-navy/70" };
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {banners.map((b) => (
        <Link key={b.title} href={b.href} className="group relative flex min-h-[200px] overflow-hidden rounded-2xl shadow-card">
          <Image src={b.image} alt="" fill sizes="(max-width: 768px) 100vw, 33vw" className="object-cover transition duration-700 group-hover:scale-105" />
          <div className={`absolute inset-0 bg-gradient-to-r ${tone[b.tone] ?? tone.navy} to-transparent`} />
          <div className="relative z-10 flex max-w-[75%] flex-col justify-center p-6 text-white">
            <h3 className="font-display text-xl font-extrabold leading-tight">{b.title}</h3>
            <p className="mt-1.5 text-sm text-white/85">{b.subtitle}</p>
            <span className="mt-4 inline-flex w-fit items-center gap-1 rounded-full bg-gold px-4 py-1.5 text-sm font-bold text-navy transition group-hover:gap-2">
              {b.cta}<ChevronRight className="size-4" aria-hidden />
            </span>
          </div>
        </Link>
      ))}
    </div>
  );
}

/* ---------- Brand carousel (CSS marquee, pauses on hover; static list under reduced motion) ---------- */
export function BrandCarousel({ brands }: { brands: { slug: string; name: string; logo?: string }[] }) {
  if (!brands.length) return null;
  const loop = [...brands, ...brands];
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-line bg-white py-5 [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]">
      <ul className="flex w-max animate-marquee gap-4 group-hover:[animation-play-state:paused] motion-reduce:animate-none">
        {loop.map((b, k) => (
          <li key={`${b.slug}-${k}`} aria-hidden={k >= brands.length}>
            <Link href={`/brands/${b.slug}`} tabIndex={k >= brands.length ? -1 : 0} className="flex h-16 min-w-40 items-center justify-center rounded-xl border border-line px-6 font-display text-lg font-extrabold text-navy transition hover:border-gold hover:bg-cream">
              {b.logo ? <Image src={b.logo} alt={b.name} width={140} height={48} className="h-10 w-auto object-contain" /> : b.name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------- About split ---------- */
export function AboutSplit({ m, text }: L & { text: string }) {
  return (
    <div className="grid items-center gap-8 overflow-hidden rounded-3xl bg-cream lg:grid-cols-2">
      <div className="relative aspect-[7/6] lg:aspect-auto lg:h-full lg:min-h-[420px]">
        <Image src={IMG.about} alt={m.home.illustrative} fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
        <span className="absolute bottom-3 left-3 rounded-full bg-black/55 px-3 py-1 text-[11px] font-medium text-white">{m.home.illustrative}</span>
      </div>
      <div className="p-6 sm:p-10">
        <p className="text-sm font-bold uppercase tracking-wider text-promo">Importadora Al Costo</p>
        <h2 className="mt-2 font-display text-3xl font-extrabold text-navy">{m.home.aboutTitle}</h2>
        <p className="mt-4 leading-relaxed text-ink/80">{text}</p>
        <p className="mt-3 font-display text-lg font-bold italic text-navy">{m.home.slogan}</p>
        <Link href="/about" className="mt-6 inline-flex items-center gap-2 rounded-full bg-navy px-6 py-3 font-bold text-white transition hover:bg-navy-700">
          {m.home.aboutCta}<ChevronRight className="size-4" aria-hidden />
        </Link>
      </div>
    </div>
  );
}

/* ---------- Genuine reviews only ---------- */
type ReviewItem = { _id: string; authorName: string; rating: number; text: string; verifiedPurchase: boolean; product?: { slug: string; name: { es: string; en?: string } } };
export function ReviewsBlock({ m, locale, reviews }: L & { reviews: ReviewItem[] }) {
  if (!reviews.length) return <p className="rounded-2xl border border-dashed border-line bg-soft p-8 text-center text-muted">{m.home.reviewsEmpty}</p>;
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {reviews.map((r) => (
        <li key={r._id} className="relative rounded-2xl border border-line bg-white p-6 shadow-card">
          <Quote className="absolute right-5 top-5 size-8 text-gold/40" aria-hidden />
          <Stars value={r.rating} />
          <p className="mt-3 line-clamp-5 text-[15px] leading-relaxed text-ink/85">{r.text}</p>
          <p className="mt-4 font-bold text-ink">{r.authorName}</p>
          {r.verifiedPurchase && <p className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-wa"><BadgeCheck className="size-4" aria-hidden />{m.product.verified}</p>}
          {r.product && <Link href={`/products/${r.product.slug}`} className="mt-1 block text-xs text-muted hover:underline">{tr(r.product.name, locale)}</Link>}
        </li>
      ))}
    </ul>
  );
}

/* ---------- Blog teaser ---------- */
type PostItem = { _id: string; slug: string; title: { es: string; en?: string }; excerpt: { es: string; en?: string }; cover?: string; publishedAt?: string };
export function BlogTeaser({ m, locale, posts }: L & { posts: PostItem[] }) {
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {posts.map((p, k) => (
        <li key={p._id}>
          <Link href={`/blogs/${p.slug}`} className="group block overflow-hidden rounded-2xl border border-line bg-white shadow-card transition hover:-translate-y-1 hover:shadow-lift">
            <span className="relative block aspect-[3/2] overflow-hidden bg-soft">
              <Image src={p.cover || IMG.blog[k % IMG.blog.length]} alt="" fill sizes="(max-width: 640px) 100vw, 33vw" className="object-cover transition duration-500 group-hover:scale-105" />
            </span>
            <span className="block p-5">
              <span className="line-clamp-2 font-display text-lg font-extrabold text-ink group-hover:text-navy-700">{tr(p.title, locale)}</span>
              <span className="mt-2 line-clamp-2 block text-sm text-muted">{tr(p.excerpt, locale)}</span>
              <span className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-navy">{m.common.readMore}<ChevronRight className="size-4" aria-hidden /></span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function WholesalePoints({ m }: { m: Messages }) {
  return (
    <ul className="mt-5 space-y-2.5">
      {m.home.wholesalePoints.map((p) => (
        <li key={p} className="flex items-center gap-2.5 font-semibold"><CheckCircle2 className="size-5 text-gold" aria-hidden />{p}</li>
      ))}
    </ul>
  );
}
