"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ShieldCheck, FileText } from "lucide-react";

type Props = {
  order: { id: string; paymentMethod: string; paymentStatus: string; fulfillmentStatus: string; carrier: string; trackingNumber: string };
  payment: { provider?: string; providerReference?: string; customerReference?: string; sandbox?: boolean } | null;
  receipts: { id: string; mimeType: string; size: number; createdAt: string }[];
};

const FUL = ["unfulfilled", "preparing", "shipped", "delivered", "cancelled", "returned"];

export function OrderActions({ order, payment, receipts }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [carrier, setCarrier] = useState(order.carrier);
  const [tracking, setTracking] = useState(order.trackingNumber);
  const [note, setNote] = useState("");

  async function act(body: Record<string, unknown>, confirmMsg?: string) {
    if (confirmMsg && !confirm(confirmMsg)) return;
    setBusy(true);
    try {
      const r = await fetch(`/api/admin/orders/${order.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      toast.success("Actualizado");
      router.refresh();
    } catch (e) {
      toast.error((e as Error).message || "Error");
    } finally {
      setBusy(false);
    }
  }

  const canVerify = order.paymentMethod === "bank_qr" && ["pending", "awaiting_verification"].includes(order.paymentStatus);
  return (
    <aside className="h-fit space-y-4">
      <section className="rounded-2xl border border-line bg-white p-5 shadow-card">
        <h2 className="mb-3 font-bold">Pago</h2>
        <dl className="space-y-1 text-sm">
          <div><dt className="inline text-muted">Método: </dt><dd className="inline font-semibold">{order.paymentMethod}{payment?.sandbox && " (sandbox)"}</dd></div>
          {payment?.provider && <div><dt className="inline text-muted">Proveedor: </dt><dd className="inline">{payment.provider} · {payment.providerReference}</dd></div>}
          {payment?.customerReference && <div><dt className="inline text-muted">Ref. transferencia (cliente): </dt><dd className="inline font-semibold">{payment.customerReference}</dd></div>}
        </dl>
        {receipts.length > 0 && (
          <ul className="mt-3 space-y-1">
            {receipts.map((r) => (
              <li key={r.id}><a href={`/api/admin/receipts/${r.id}`} target="_blank" rel="noopener" className="flex items-center gap-1.5 text-sm font-semibold text-navy hover:underline"><FileText className="size-4" />Comprobante ({Math.round(r.size / 1024)} KB)</a></li>
            ))}
          </ul>
        )}
        {canVerify && (
          <div className="mt-4 space-y-2 rounded-xl bg-cream p-3">
            <p className="text-xs text-ink/80">Confirme el depósito directamente en la banca en línea antes de marcar como pagado. Nunca confíe solo en la imagen del comprobante.</p>
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Nota de verificación (nº de transacción bancaria)" className="h-9 w-full rounded-lg border border-line px-2 text-sm" />
            <div className="flex gap-2">
              <button disabled={busy || !note.trim()} onClick={() => act({ payment: "paid", note }, "¿Confirmas que verificaste el depósito en el banco?")} className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-wa px-3 py-2 text-sm font-bold text-white disabled:opacity-50"><ShieldCheck className="size-4" />Marcar pagado</button>
              <button disabled={busy} onClick={() => act({ payment: "failed", note }, "¿Rechazar este pago? Se liberará el stock.")} className="rounded-lg border border-promo px-3 py-2 text-sm font-bold text-promo">Rechazar</button>
            </div>
          </div>
        )}
        {order.paymentStatus === "paid" && (
          <button disabled={busy} onClick={() => act({ payment: "refunded", note: "Reembolso registrado" }, "Registrar reembolso? (El reembolso del dinero se realiza fuera del sistema/proveedor.)")} className="mt-3 w-full rounded-lg border border-line px-3 py-2 text-sm font-semibold">Registrar reembolso</button>
        )}
      </section>
      <section className="rounded-2xl border border-line bg-white p-5 shadow-card">
        <h2 className="mb-3 font-bold">Preparación y envío</h2>
        <div className="space-y-2">
          <input value={carrier} onChange={(e) => setCarrier(e.target.value)} placeholder="Transportista" className="h-9 w-full rounded-lg border border-line px-2 text-sm" />
          <input value={tracking} onChange={(e) => setTracking(e.target.value)} placeholder="Nº de guía" className="h-9 w-full rounded-lg border border-line px-2 text-sm" />
          <div className="grid grid-cols-2 gap-2">
            {FUL.filter((s) => s !== order.fulfillmentStatus).map((s) => (
              <button key={s} disabled={busy || (s === "shipped" && order.paymentStatus !== "paid")} onClick={() => act({ fulfillment: s, carrier, trackingNumber: tracking }, s === "cancelled" ? "¿Cancelar el pedido? Se devolverá el stock." : undefined)}
                className={`rounded-lg px-2 py-2 text-xs font-bold disabled:opacity-40 ${s === "cancelled" ? "border border-promo text-promo" : "bg-soft hover:bg-gold/30"}`}>{s}</button>
            ))}
          </div>
          {order.paymentStatus !== "paid" && <p className="text-xs text-muted">No se puede marcar como enviado hasta que el pago esté confirmado.</p>}
        </div>
      </section>
    </aside>
  );
}
