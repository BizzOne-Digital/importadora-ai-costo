import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { getT } from "@/lib/i18n";
import { getBrands } from "@/services/site";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getT();
  return { title: m.nav.brands, alternates: { canonical: "/brands" } };
}

export default async function BrandsPage() {
  const [{ m }, brands] = await Promise.all([getT(), getBrands()]);
  return (
    <div className="mx-auto max-w-[1440px] px-3 py-8 sm:px-5">
      <h1 className="font-display text-3xl font-extrabold">{m.nav.brands}</h1>
      {brands.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed border-line bg-soft p-10 text-center text-muted">{m.common.comingSoon}</p>
      ) : (
        <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {brands.map((b) => (
            <li key={b.slug}>
              <Link href={`/brands/${b.slug}`} className="flex h-28 items-center justify-center rounded-2xl border border-line bg-white p-4 text-center font-display text-lg font-extrabold text-navy shadow-card transition hover:-translate-y-1 hover:border-gold hover:shadow-lift">
                {b.logo ? <Image src={b.logo} alt={b.name} width={160} height={64} className="h-14 w-auto object-contain" /> : b.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
