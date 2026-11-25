import type { Metadata } from "next";
import Link from "next/link";
import { Gift } from "lucide-react";
import { getSessionUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { formatMoney } from "@/lib/format";
import { getMyOrders, getMyDiscounts, getMyMembership } from "@/services/account";
import { getSettings } from "@/services/site";

export const metadata: Metadata = { title: "Account", robots: { index: false } };

export default async function AccountPage() {
  const user = (await getSessionUser())!;
  const [{ m, locale }, orders, disc, mem, s] = await Promise.all([getT(), getMyOrders(user.id, 5), getMyDiscounts(user.email), getMyMembership(user.id), getSettings()]);
  const st = m.order.status as Record<string, string>;
  const usedKinds = new Set(disc.used.map((u: { kind: string }) => u.kind));
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-extrabold">{m.account.title}</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        <section className="rounded-2xl border border-line bg-white p-5 shadow-card">
          <h2 className="flex items-center gap-2 font-bold"><Gift className="size-5 text-promo" aria-hidden />{m.account.discounts}</h2>
          {disc.subscribed && s.welcomePopup.enabled ? (
            <ul className="mt-3 space-y-2 text-sm">
              <li className="flex justify-between"><span>{m.account.welcomeDiscount} {s.welcomePopup.firstPercent}%</span><span className="font-bold">{usedKinds.has("welcome_1") ? "✓" : m.order.status.active}</span></li>
              <li className="flex justify-between"><span>{m.account.welcomeDiscount} {s.welcomePopup.secondPercent}%</span><span className="font-bold">{usedKinds.has("welcome_2") ? "✓" : m.order.status.active}</span></li>
            </ul>
          ) : (
            <p className="mt-2 text-sm text-muted">{m.home.newsletterText}</p>
          )}
        </section>
        <section className="rounded-2xl border border-line bg-white p-5 shadow-card">
          <h2 className="font-bold">{m.account.membership}</h2>
          <p className="mt-2 text-sm">{mem ? `${m.vip.status}: ${st[mem.status] ?? mem.status}` : m.vip.subtitle}</p>
          <Link href="/account/membership" className="mt-3 inline-block text-sm font-bold text-navy hover:underline">{m.common.viewMore} →</Link>
        </section>
      </div>
      <section className="rounded-2xl border border-line bg-white p-5 shadow-card">
        <div className="mb-3 flex items-center justify-between"><h2 className="font-bold">{m.account.orders}</h2><Link href="/account/orders" className="text-sm font-bold text-navy hover:underline">{m.common.viewMore}</Link></div>
        {orders.length === 0 ? <p className="text-sm text-muted">{m.account.noOrders}</p> : (
          <ul className="divide-y divide-line">
            {orders.map((o: { _id: string; reference: string; totalCents: number; paymentStatus: string; createdAt: string }) => (
              <li key={o._id}><Link href={`/account/orders/${o._id}`} className="flex items-center justify-between py-3 text-sm hover:text-navy">
                <span className="font-semibold">{o.reference}</span><span>{st[o.paymentStatus]}</span><span className="font-bold">{formatMoney(o.totalCents, locale)}</span>
              </Link></li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
