import Image from "next/image";
import Link from "next/link";
import { IMG } from "@/config/images";

export function PageHero({ title, subtitle, image, crumbs }: { title: string; subtitle?: string; image?: string; crumbs?: { home: string } }) {
  return (
    <section className="navy-gradient relative overflow-hidden text-white">
      <Image src={image || IMG.pageBanner} alt="" fill sizes="100vw" priority className="object-cover opacity-20" />
      <div className="relative mx-auto max-w-[1200px] px-5 py-12 sm:py-16">
        {crumbs && <nav aria-label="Breadcrumb" className="mb-2 text-sm text-white/70"><Link href="/" className="hover:underline">{crumbs.home}</Link> / <span className="text-white">{title}</span></nav>}
        <h1 className="font-display text-3xl font-extrabold sm:text-4xl"><span className="gold-text">{title}</span></h1>
        {subtitle && <p className="mt-2 max-w-2xl text-white/85">{subtitle}</p>}
      </div>
      <div className="h-1.5 bg-[linear-gradient(90deg,#FFC800_0_33%,#051C43_33%_66%,#D50026_66%)]" />
    </section>
  );
}
