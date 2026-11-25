import type { Metadata } from "next";
import { getT } from "@/lib/i18n";
import { getSessionUser } from "@/lib/auth";
import { connectDB, isDbConfigured } from "@/lib/db";
import { User } from "@/models/users";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getT();
  return { title: m.checkout.title, robots: { index: false } };
}

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ coupon?: string }> }) {
  const [user, sp] = await Promise.all([getSessionUser(), searchParams]);
  let prefill: { name: string; email: string; phone: string; whatsapp: string; address?: Record<string, string> } | null = null;
  if (user && isDbConfigured()) {
    await connectDB();
    const u = await User.findById(user.id).select("name email phone whatsapp addresses").lean();
    if (u) {
      const a = u.addresses?.find((x: { isDefault?: boolean }) => x.isDefault) ?? u.addresses?.[0];
      prefill = {
        name: u.name, email: u.email, phone: u.phone ?? "", whatsapp: u.whatsapp ?? "",
        address: a ? { province: a.province, city: a.city, address: a.address, details: a.details ?? "", postalCode: a.postalCode ?? "" } : undefined,
      };
    }
  }
  return <CheckoutForm prefill={prefill} signedIn={!!user} initialCoupon={sp.coupon?.slice(0, 40) ?? ""} />;
}
