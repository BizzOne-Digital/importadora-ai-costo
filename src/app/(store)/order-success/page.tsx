import type { Metadata } from "next";
import Link from "next/link";
import { getT } from "@/lib/i18n";
import { OrderStatusView } from "@/components/checkout/OrderStatusView";

export const metadata: Metadata = { title: "Pedido", robots: { index: false } };

export default async function OrderSuccessPage({ searchParams }: { searchParams: Promise<{ ref?: string; t?: string }> }) {
  const [{ m }, sp] = await Promise.all([getT(), searchParams]);
  return (
    <div className="mx-auto max-w-3xl px-3 py-10 sm:px-5">
      {sp.ref ? <OrderStatusView reference={sp.ref} token={sp.t} success /> : <p className="text-muted">{m.order.notFound}</p>}
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/products" className="gold-gradient rounded-lg px-5 py-3 font-bold text-navy">{m.cart.continue}</Link>
        <Link href={`/track-order${sp.ref ? `?ref=${sp.ref}` : ""}`} className="rounded-lg border border-line px-5 py-3 font-bold">{m.order.track}</Link>
      </div>
    </div>
  );
}
