import Link from "next/link";
import { connectDB } from "@/lib/db";
import { formatMoney } from "@/lib/format";
import { isCardConfigured } from "@/lib/payments";
import { Payment } from "@/models/commerce";
import { getSettings } from "@/services/site";
import { StatusPill } from "@/components/admin/StatusPill";

/** Payment configuration status (no secrets shown) + transaction log. */
export default async function PaymentsAdmin() {
  await connectDB();
  const [s, txs] = await Promise.all([getSettings(), Payment.find().sort({ createdAt: -1 }).limit(100).populate("order", "reference").lean()]);
  const rows = [
    { label: "Proveedor de tarjeta (PAYMENT_PROVIDER)", ok: !!process.env.PAYMENT_PROVIDER, value: process.env.PAYMENT_PROVIDER || "No configurado" },
    { label: "Credenciales del proveedor", ok: isCardConfigured(), value: isCardConfigured() ? "Configuradas (ocultas)" : "Pendientes" },
    { label: "Modo", ok: true, value: process.env.PAYMENT_SANDBOX === "true" ? "Sandbox (pruebas)" : "Producción" },
    { label: "Tarjeta habilitada en la tienda", ok: s.payments.cardEnabled, value: s.payments.cardEnabled ? "Sí" : "No" },
    { label: "Transferencia/QR habilitado", ok: s.payments.qrEnabled, value: s.payments.qrEnabled ? `Sí · ${s.payments.qr?.bankName ?? ""}` : "No (configurar datos bancarios en Ajustes)" },
  ];
  return (
    <div className="space-y-5">
      <h1 className="font-display text-2xl font-extrabold">Pagos</h1>
      <section className="rounded-2xl border border-line bg-white p-5 shadow-card">
        <ul className="divide-y divide-line text-sm">
          {rows.map((r) => <li key={r.label} className="flex justify-between gap-3 py-2"><span>{r.label}</span><span className={`font-semibold ${r.ok ? "text-wa" : "text-promo"}`}>{r.value}</span></li>)}
        </ul>
        <p className="mt-3 text-sm text-muted">Los pagos con tarjeta se confirman solo mediante webhook firmado del proveedor. El adaptador del proveedor (PayPhone, Kushki o Datafast) se implementa tras confirmar el proveedor y su documentación vigente. <Link href="/admin/settings" className="font-semibold text-navy underline">Configurar métodos</Link></p>
      </section>
      <div className="overflow-x-auto rounded-2xl border border-line bg-white shadow-card">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-soft text-xs uppercase text-muted"><tr><th className="p-3">Fecha</th><th className="p-3">Pedido</th><th className="p-3">Método</th><th className="p-3">Referencia</th><th className="p-3">Estado</th><th className="p-3 text-right">Monto</th></tr></thead>
          <tbody className="divide-y divide-line">
            {txs.length === 0 && <tr><td colSpan={6} className="p-8 text-center text-muted">Sin transacciones.</td></tr>}
            {txs.map((t) => {
              const o = t.order as { _id?: string; reference?: string } | null;
              return (
                <tr key={String(t._id)}>
                  <td className="p-3">{new Date(t.createdAt).toLocaleString("es-EC", { timeZone: "America/Guayaquil" })}</td>
                  <td className="p-3">{o?._id ? <Link href={`/admin/orders/${o._id}`} className="font-semibold text-navy hover:underline">{o.reference}</Link> : t.membership ? "Membresía" : "—"}</td>
                  <td className="p-3">{t.method}{t.sandbox && " (sandbox)"}</td>
                  <td className="p-3 text-xs">{t.providerReference || t.customerReference || "—"}</td>
                  <td className="p-3"><StatusPill s={t.status} /></td>
                  <td className="p-3 text-right font-bold">{formatMoney(t.amountCents)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
