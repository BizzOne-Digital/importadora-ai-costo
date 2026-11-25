import Link from "next/link";
import { getT } from "@/lib/i18n";

export default async function NotFound() {
  const { m } = await getT();
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <p className="font-display text-7xl font-extrabold text-gold">404</p>
      <h1 className="mt-2 font-display text-2xl font-extrabold">{m.common.notFound}</h1>
      <p className="mt-2 text-muted">{m.common.notFoundText}</p>
      <div className="mt-6 flex justify-center gap-3">
        <Link href="/" className="rounded-lg bg-navy px-5 py-3 font-bold text-white">{m.common.home}</Link>
        <Link href="/products" className="gold-gradient rounded-lg px-5 py-3 font-bold text-navy">{m.nav.products}</Link>
      </div>
    </div>
  );
}
