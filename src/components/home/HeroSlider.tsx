"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ChevronRight as Arrow, Pause, Play, ShieldCheck, Truck, ShoppingBag, Brush, Package } from "lucide-react";
import { useT, interpolate } from "@/components/providers/I18nProvider";
import { WhatsAppIcon } from "@/components/shared/BrandIcons";
import { Logo } from "@/components/shared/Logo";

export type Slide = {
  id: string;
  kind: "brand" | "content";
  title?: string;
  subtitle?: string;
  imageDesktop: string;
  imageMobile?: string;
  ctas: { label: string; href: string; variant: "navy" | "red" | "green" | "yellow" }[];
};

const BTN: Record<string, string> = {
  navy: "bg-navy text-white hover:bg-navy-700",
  red: "promo-gradient text-white hover:brightness-110",
  green: "bg-wa text-white hover:brightness-110",
  yellow: "gold-gradient text-navy hover:brightness-105",
};
const CTA_ICON = { navy: Brush, red: ShoppingBag, green: WhatsAppIcon, yellow: Package };

export function HeroSlider({ slides, logo }: { slides: Slide[]; logo?: string }) {
  const { m } = useT();
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovering, setHovering] = useState(false);
  const touch = useRef<number | null>(null);
  const n = slides.length;
  const go = useCallback((k: number) => setI(((k % n) + n) % n), [n]);

  useEffect(() => {
    if (n < 2 || paused || hovering || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => go(i + 1), 6500);
    return () => clearTimeout(t);
  }, [i, n, paused, hovering, go]);

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Importadora Al Costo"
      className="relative overflow-hidden bg-cream"
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      onFocusCapture={() => setHovering(true)}
      onBlurCapture={() => setHovering(false)}
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touch.current == null) return;
        const dx = e.changedTouches[0].clientX - touch.current;
        if (Math.abs(dx) > 45) go(i + (dx < 0 ? 1 : -1));
        touch.current = null;
      }}
    >
      <div className="relative h-[620px] sm:h-[560px] lg:h-[460px] xl:h-[500px]">
        {slides.map((s, k) => (
          <div
            key={s.id}
            role="group"
            aria-roledescription="slide"
            aria-label={interpolate(m.common.slide, { n: k + 1 })}
            aria-hidden={k !== i}
            inert={k !== i}
            className={`absolute inset-0 transition-opacity duration-700 ${k === i ? "z-10 opacity-100" : "z-0 opacity-0"}`}
          >
            {s.kind === "brand" ? <BrandSlide s={s} logo={logo} priority={k === 0} /> : <ContentSlide s={s} />}
          </div>
        ))}
      </div>

      {n > 1 && (
        <>
          <button type="button" onClick={() => go(i - 1)} aria-label={m.common.prev} className="absolute left-3 top-1/2 z-20 hidden size-11 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-navy shadow-card transition hover:scale-105 sm:grid">
            <ChevronLeft className="size-6" />
          </button>
          <button type="button" onClick={() => go(i + 1)} aria-label={m.common.next} className="absolute right-3 top-1/2 z-20 hidden size-11 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-navy shadow-card transition hover:scale-105 sm:grid">
            <ChevronRight className="size-6" />
          </button>
          <div className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2">
            {slides.map((s, k) => (
              <button key={s.id} type="button" onClick={() => go(k)} aria-label={interpolate(m.common.slide, { n: k + 1 })} aria-current={k === i}
                className={`h-2.5 rounded-full transition-all ${k === i ? "w-6 bg-navy" : "w-2.5 bg-navy/30 hover:bg-navy/50"}`} />
            ))}
            <button type="button" onClick={() => setPaused((p) => !p)} aria-label={paused ? m.common.play : m.common.pause} className="ml-1 grid size-6 place-items-center rounded-full bg-white/80 text-navy">
              {paused ? <Play className="size-3" /> : <Pause className="size-3" />}
            </button>
          </div>
        </>
      )}
    </section>
  );
}

function Ctas({ ctas }: { ctas: Slide["ctas"] }) {
  return (
    <div className="flex w-full flex-col items-stretch gap-2.5 px-4 sm:flex-row sm:flex-wrap sm:justify-center sm:gap-4 sm:px-0">
      {ctas.map((c) => {
        const Icon = CTA_ICON[c.variant];
        const external = c.href.startsWith("http");
        const cls = `group flex h-12 items-center justify-center gap-3 rounded-full px-6 text-[15px] font-bold shadow-card ring-1 ring-black/5 transition hover:-translate-y-0.5 hover:shadow-lift sm:h-[52px] sm:min-w-[240px] sm:text-base ${BTN[c.variant]}`;
        const inner = (
          <>
            <Icon className="size-6" aria-hidden />
            {c.label}
            <Arrow className="size-5 transition group-hover:translate-x-0.5" aria-hidden />
          </>
        );
        return external ? (
          <a key={c.label} href={c.href} target="_blank" rel="noopener noreferrer" className={cls}>{inner}</a>
        ) : (
          <Link key={c.label} href={c.href} className={cls}>{inner}</Link>
        );
      })}
    </div>
  );
}

function BrandSlide({ s, logo, priority }: { s: Slide; logo?: string; priority: boolean }) {
  const { m } = useT();
  const icons = [ShieldCheck, Truck, ShoppingBag];
  return (
    <div className="relative size-full">
      {/* Supplied hero composition: products on both sides, centre kept clear for logo + CTAs */}
      <Image src={s.imageDesktop} alt="" fill priority={priority} sizes="100vw" className="hidden object-cover object-center md:block" />
      <Image src={s.imageMobile || s.imageDesktop} alt="" fill priority={priority} sizes="100vw" className="object-cover object-center md:hidden" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgb(255_248_236/0.85)_0%,rgb(255_248_236/0.55)_35%,transparent_65%)] md:bg-[radial-gradient(ellipse_at_center,rgb(255_248_236/0.6)_0%,transparent_45%)]" />
      <div className="relative z-10 mx-auto flex h-full max-w-3xl flex-col items-center justify-center px-3 pb-10 pt-4 text-center">
        <h1 className="sr-only">Importadora Al Costo — {m.home.slogan}</h1>
        <Logo src="/images/brand/logo-temp.svg" priority className="h-36 w-[300px] drop-shadow-[0_6px_14px_rgb(5_28_67/0.25)] sm:h-44 sm:w-[420px] xl:h-48 xl:w-[460px]" sizes="(max-width: 640px) 300px, 460px" />
        <p className="mt-1 font-display text-2xl font-extrabold italic text-navy sm:text-[28px]">{m.home.slogan}</p>
        <p className="mt-2 max-w-2xl text-sm text-ink/75 sm:text-[15px]">{m.home.headline}</p>
        <ul className="mt-4 flex items-start justify-center gap-4 sm:gap-8">
          {m.home.heroBenefits.map((b, k) => {
            const Icon = icons[k];
            return (
              <li key={b} className="flex w-24 flex-col items-center gap-1 text-[12px] font-bold leading-tight text-navy sm:w-32 sm:text-[13px]">
                <span className="grid size-11 place-items-center rounded-full border-2 border-gold bg-navy text-gold shadow-card"><Icon className="size-5" aria-hidden /></span>
                {b}
              </li>
            );
          })}
        </ul>
        <div className="mt-5 w-full"><Ctas ctas={s.ctas} /></div>
      </div>
    </div>
  );
}

function ContentSlide({ s }: { s: Slide }) {
  return (
    <div className="relative size-full">
      <Image src={s.imageDesktop} alt="" fill sizes="100vw" className="hidden object-cover sm:block" />
      <Image src={s.imageMobile || s.imageDesktop} alt="" fill sizes="100vw" className="object-cover sm:hidden" />
      <div className="absolute inset-0 bg-gradient-to-r from-navy-900/85 via-navy/55 to-transparent" />
      <div className="relative z-10 mx-auto flex h-full max-w-[1440px] flex-col justify-center px-6 pb-12 sm:px-14">
        <div className="max-w-xl text-white">
          <h2 className="font-display text-3xl font-extrabold leading-tight sm:text-5xl">
            <span className="gold-text">{s.title}</span>
          </h2>
          {s.subtitle && <p className="mt-3 text-base text-white/85 sm:text-lg">{s.subtitle}</p>}
          <div className="mt-6 [&>div]:justify-start [&>div]:px-0"><Ctas ctas={s.ctas} /></div>
        </div>
      </div>
    </div>
  );
}
