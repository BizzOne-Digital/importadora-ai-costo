import Link from "next/link";
import { getSessionUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { formatMoney } from "@/lib/format";
import { getMyOrders } from "@/services/account";

export default async function MyOrdersPage() {
  const user = (await getSessionUser())!;
  const [{ m, locale }, orders] = await Promise.all([getT(), getMyOrders(user.id)]);
  const st = m.order.status as Record<string, string>;
  return (
    <div>
      <h1 className="mb-4 font-display text-2xl font-extrabold">{m.account.orders}</h1>
      {orders.length === 0 ? <p className="rounded-2xl bg-soft p-8 text-center text-muted">{m.account.noOrders}</p> : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-white shadow-card">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="bg-soft text-xs uppercase text-muted"><tr><th className="p-3">{m.order.reference}</th><th className="p-3">{m.order.date}</th><th className="p-3">{m.order.paymentStatus}</th><th className="p-3">{m.order.fulfillmentStatus}</th><th className="p-3 text-right">{m.cart.total}</th></tr></thead>
            <tbody className="divide-y divide-line">
              {orders.map((o: { _id: string; reference: string; totalCents: number; paymentStatus: string; fulfillmentStatus: string; createdAt: string }) => (
                <tr key={o._id} className="hover:bg-soft">
                  <td className="p-3"><Link href={`/account/orders/${o._id}`} className="font-bold text-navy hover:underline">{o.reference}</Link></td>
                  <td className="p-3">{new Date(o.createdAt).toLocaleDateString(locale === "es" ? "es-EC" : "en-US")}</td>
                  <td className="p-3">{st[o.paymentStatus]}</td>
                  <td className="p-3">{st[o.fulfillmentStatus]}</td>
                  <td className="p-3 text-right font-bold">{formatMoney(o.totalCents, locale)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
