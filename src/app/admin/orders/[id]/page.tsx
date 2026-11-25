import { notFound } from "next/navigation";
import { connectDB } from "@/lib/db";
import { formatMoney } from "@/lib/format";
import { Order, Payment, PrivatePaymentReceipt } from "@/models/commerce";
import { OrderActions } from "@/components/admin/OrderActions";
import { StatusPill } from "@/components/admin/StatusPill";

export default async function AdminOrder({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-f0-9]{24}$/i.test(id)) notFound();
  await connectDB();
  const [o, payment, receipts] = await Promise.all([
    Order.findById(id).lean(),
    Payment.findOne({ order: id }).lean(),
    PrivatePaymentReceipt.find({ order: id }).select("mimeType size createdAt").lean(),
  ]);
  if (!o) notFound();
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-display text-2xl font-extrabold">{o.reference}</h1>
        <StatusPill s={o.paymentStatus} /><StatusPill s={o.fulfillmentStatus} />
      </div>
      <div className="grid gap-5 xl:grid-cols-[1fr_380px]">
        <div className="space-y-5">
          <section className="grid gap-4 rounded-2xl border border-line bg-white p-5 shadow-card sm:grid-cols-2">
            <div><h2 className="mb-2 font-bold">Cliente</h2><p>{o.customer.name}</p><p className="text-sm">{o.customer.email}</p><p className="text-sm">{o.customer.phone} {o.customer.whatsapp && `· WA ${o.customer.whatsapp}`}</p></div>
            <div><h2 className="mb-2 font-bold">Envío</h2><p className="text-sm">{o.shippingAddress?.address}</p><p className="text-sm">{o.shippingAddress?.city}, {o.shippingAddress?.province} {o.shippingAddress?.postalCode}</p><p className="text-sm text-muted">{o.shippingAddress?.details}</p>{o.notes && <p className="mt-2 rounded bg-cream p-2 text-sm">Nota: {o.notes}</p>}</div>
          </section>
          <section className="rounded-2xl border border-line bg-white p-5 shadow-card">
            <h2 className="mb-2 font-bold">Productos</h2>
            <table className="w-full text-sm">
              <tbody className="divide-y divide-line">
                {o.items.map((it: { name: string; sku: string; qty: number; unitCents: number; lineCents: number }, k: number) => <tr key={k}><td className="py-2">{it.name}<br /><span className="text-xs text-muted">SKU {it.sku}</span></td><td className="py-2 text-center">{it.qty} × {formatMoney(it.unitCents)}</td><td className="py-2 text-right font-semibold">{formatMoney(it.lineCents)}</td></tr>)}
              </tbody>
            </table>
            <dl className="mt-3 space-y-1 border-t border-line pt-3 text-sm">
              <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatMoney(o.subtotalCents)}</dd></div>
              {o.discounts.map((d: { label?: string; code?: string; amountCents?: number }, k: number) => <div key={k} className="flex justify-between text-wa"><dt>{d.label} ({d.code})</dt><dd>−{formatMoney(d.amountCents)}</dd></div>)}
              <div className="flex justify-between"><dt>Envío</dt><dd>{formatMoney(o.shippingCents)}</dd></div>
              {o.taxCents > 0 && <div className="flex justify-between"><dt>Impuestos</dt><dd>{formatMoney(o.taxCents)}</dd></div>}
              <div className="flex justify-between text-base font-extrabold"><dt>Total</dt><dd>{formatMoney(o.totalCents)}</dd></div>
            </dl>
          </section>
          <section className="rounded-2xl border border-line bg-white p-5 shadow-card">
            <h2 className="mb-2 font-bold">Historial</h2>
            <ol className="space-y-1.5 text-sm">
              {[...o.history].reverse().map((h, k) => <li key={k} className="flex gap-3"><span className="w-40 shrink-0 text-muted">{new Date(h.at!).toLocaleString("es-EC", { timeZone: "America/Guayaquil" })}</span><span className="font-semibold">{h.status}</span><span className="text-muted">{h.note} {h.by && `· ${h.by}`}</span></li>)}
            </ol>
          </section>
        </div>
        <OrderActions
          order={{ id, paymentMethod: o.paymentMethod, paymentStatus: o.paymentStatus, fulfillmentStatus: o.fulfillmentStatus, carrier: o.shipment?.carrier ?? "", trackingNumber: o.shipment?.trackingNumber ?? "" }}
          payment={payment ? { provider: payment.provider, providerReference: payment.providerReference, customerReference: payment.customerReference, sandbox: payment.sandbox } : null}
          receipts={receipts.map((r) => ({ id: String(r._id), mimeType: r.mimeType, size: r.size, createdAt: String(r.createdAt) }))}
        />
      </div>
    </div>
  );
}
