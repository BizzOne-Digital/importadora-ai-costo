import Link from "next/link";
import { Download } from "lucide-react";
import { connectDB } from "@/lib/db";
import { formatMoney } from "@/lib/format";
import { Order, PAYMENT_STATUSES, FULFILLMENT_STATUSES } from "@/models/commerce";
import { StatusPill } from "@/components/admin/StatusPill";

const PER = 30;
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export default async function AdminOrders({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const filter: Record<string, unknown> = {};
  if (sp.payment && (PAYMENT_STATUSES as readonly string[]).includes(sp.payment)) filter.paymentStatus = sp.payment;
  if (sp.fulfillment && (FULFILLMENT_STATUSES as readonly string[]).includes(sp.fulfillment)) filter.fulfillmentStatus = sp.fulfillment;
  if (sp.q) { const rx = new RegExp(esc(sp.q.slice(0, 60)), "i"); filter.$or = [{ reference: rx }, { "customer.email": rx }, { "customer.name": rx }]; }
  await connectDB();
  const [orders, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip((page - 1) * PER).limit(PER).select("reference customer.name customer.email totalCents paymentMethod paymentStatus fulfillmentStatus createdAt").lean(),
    Order.countDocuments(filter),
  ]);
  const qs = new URLSearchParams(Object.entries(sp).filter(([k, v]) => v && k !== "page") as [string, string][]);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-extrabold">Pedidos ({total})</h1>
        <a href={`/api/admin/orders/export?${qs}`} className="flex h-10 items-center gap-1.5 rounded-lg border border-line bg-white px-4 text-sm font-bold"><Download className="size-4" />Exportar CSV</a>
      </div>
      <form className="flex flex-wrap gap-2 rounded-2xl bg-white p-3 shadow-card">
        <input name="q" defaultValue={sp.q} placeholder="Referencia, nombre o correo" className="h-10 min-w-56 flex-1 rounded-lg border border-line px-3 text-sm" />
        <select name="payment" defaultValue={sp.payment ?? ""} className="h-10 rounded-lg border border-line px-2 text-sm"><option value="">Pago: todos</option>{PAYMENT_STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
        <select name="fulfillment" defaultValue={sp.fulfillment ?? ""} className="h-10 rounded-lg border border-line px-2 text-sm"><option value="">Envío: todos</option>{FULFILLMENT_STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
        <button className="h-10 rounded-lg bg-navy px-4 text-sm font-bold text-white">Filtrar</button>
      </form>
      <div className="overflow-x-auto rounded-2xl border border-line bg-white shadow-card">
        <table className="w-full min-w-[800px] text-left text-sm">
          <thead className="bg-soft text-xs uppercase text-muted"><tr><th className="p-3">Referencia</th><th className="p-3">Fecha</th><th className="p-3">Cliente</th><th className="p-3">Método</th><th className="p-3">Pago</th><th className="p-3">Envío</th><th className="p-3 text-right">Total</th></tr></thead>
          <tbody className="divide-y divide-line">
            {orders.length === 0 && <tr><td colSpan={7} className="p-8 text-center text-muted">Sin pedidos.</td></tr>}
            {orders.map((o) => (
              <tr key={String(o._id)} className="hover:bg-soft/60">
                <td className="p-3"><Link href={`/admin/orders/${o._id}`} className="font-bold text-navy hover:underline">{o.reference}</Link></td>
                <td className="p-3">{new Date(o.createdAt).toLocaleString("es-EC", { timeZone: "America/Guayaquil" })}</td>
                <td className="p-3">{o.customer.name}<br /><span className="text-xs text-muted">{o.customer.email}</span></td>
                <td className="p-3">{o.paymentMethod}</td>
                <td className="p-3"><StatusPill s={o.paymentStatus} /></td>
                <td className="p-3"><StatusPill s={o.fulfillmentStatus} /></td>
                <td className="p-3 text-right font-bold">{formatMoney(o.totalCents)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex justify-end gap-2 text-sm">
        {page > 1 && <Link href={`/admin/orders?${qs}&page=${page - 1}`} className="rounded-lg border border-line bg-white px-3 py-1.5">Anterior</Link>}
        {page * PER < total && <Link href={`/admin/orders?${qs}&page=${page + 1}`} className="rounded-lg border border-line bg-white px-3 py-1.5">Siguiente</Link>}
      </div>
    </div>
  );
}
