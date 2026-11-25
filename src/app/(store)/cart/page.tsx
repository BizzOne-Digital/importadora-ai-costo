import type { Metadata } from "next";
import { getT } from "@/lib/i18n";
import { CartView } from "@/components/cart/CartView";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getT();
  return { title: m.cart.title, robots: { index: false } };
}

export default function CartPage() {
  return <CartView />;
}
