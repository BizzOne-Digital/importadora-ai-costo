"use client";
import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { CheckCircle2, Upload, Package } from "lucide-react";
import { toast } from "sonner";
import { useT } from "@/components/providers/I18nProvider";
import { Button, Field } from "@/components/forms/fields";
import { formatMoney, safeImage, tr } from "@/lib/format";

type Order = {
  reference: string; createdAt: string; customerFirstName: string; paymentMethod: string; paymentStatus: string; fulfillmentStatus: string;
  items: { name: string; qty: number; lineCents: number; image: string }[]; subtotalCents: number; discountCents: number; shippingCents: number; taxCents: number; totalCents: number;
  discounts: { label: string; amountCents: number }[]; shipment?: { carrier?: string; trackingNumber?: string };
};
type Qr = { bankName?: string; accountHolder?: string; accountNumber?: string; accountType?: string; idNumber?: string; qrImage?: string; instructions?: { es: string; en?: string } } | null;

/** Loads an order by reference + token/email and shows status, totals and the QR payment step. */
export function OrderStatusView({ reference, token, email, success }: { reference: string; token?: string; email?: string; success?: boolean }) {
  const { m, locale } = useT();
  const [data, setData] = useState<{ order: Order; qr: Qr } | null>(null);
  const [err, setErr] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    fetch("/api/orders/track", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ reference, token, email }) })
      .then(async (r) => { const d = await r.json(); if (!r.ok) throw new Error(); setData(d); })
      .catch(() => setErr(true));
  }, [reference, token, email]);
  useEffect(load, [load]);

  async function upload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set("reference", reference);
    fd.set("token", token ?? "");
    setBusy(true);
    try {
      const r = await fetch("/api/orders/receipt", { method: "POST", body: fd });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      toast.success(m.order.receiptSent);
      load();
    } catch (e2) {
      toast.error((e2 as Error).message || m.form.error);
    } finally {
      setBusy(false);
    }
  }

  if (err) return <p role="alert" className="rounded-xl bg-promo/10 p-4 font-semibold text-promo">{m.order.notFound}</p>;
  if (!data) return <div className="h-64 animate-pulse rounded-2xl bg-soft" />;
  const { order: o, qr } = data;
  const st = m.order.status as Record<string, string>;

  return (
    <div className="space-y-6">
      {success && (
        <div className="flex items-center gap-3 rounded-2xl bg-wa/10 p-5 text-wa">
          <CheckCircle2 className="size-10 shrink-0" aria-hidden />
          <div><h1 className="font-display text-2xl font-extrabold">{m.order.successTitle}</h1><p className="text-sm text-ink/80">{m.order.reference}: <strong>{o.reference}</strong></p></div>
        </div>
      )}
      <div className="grid gap-3 rounded-2xl border border-line bg-white p-5 shadow-card sm:grid-cols-3">
        <div><p className="text-xs text-muted">{m.order.reference}</p><p className="font-bold">{o.reference}</p></div>
        <div><p className="text-xs text-muted">{m.order.paymentStatus}</p><p className="font-bold text-navy">{st[o.paymentStatus] ?? o.paymentStatus}</p></div>
        <div><p className="text-xs text-muted">{m.order.fulfillmentStatus}</p><p className="font-bold text-navy">{st[o.fulfillmentStatus] ?? o.fulfillmentStatus}</p>
          {o.shipment?.trackingNumber && <p className="text-xs text-muted">{o.shipment.carrier} #{o.shipment.trackingNumber}</p>}</div>
      </div>

      {qr && (
        <section className="rounded-2xl border-2 border-gold bg-cream p-5">
          <h2 className="font-display text-xl font-extrabold text-navy">{m.order.qrTitle}</h2>
          <div className="mt-4 grid gap-5 sm:grid-cols-[200px_1fr]">
            {qr.qrImage && <div className="relative aspect-square rounded-xl bg-white p-2"><Image src={qr.qrImage} alt="QR" fill sizes="200px" className="object-contain p-2" /></div>}
            <dl className="space-y-1.5 text-sm">
              <div><dt className="inline text-muted">{m.order.qrAmount}: </dt><dd className="inline font-display text-2xl font-extrabold text-navy">{formatMoney(o.totalCents, locale)}</dd></div>
              <div><dt className="inline text-muted">{m.order.reference}: </dt><dd className="inline font-bold">{o.reference}</dd></div>
              {qr.bankName && <div><dt className="inline text-muted">Banco: </dt><dd className="inline font-semibold">{qr.bankName}</dd></div>}
              {qr.accountHolder && <div><dt className="inline text-muted">Titular: </dt><dd className="inline font-semibold">{qr.accountHolder}</dd></div>}
              {qr.accountNumber && <div><dt className="inline text-muted">Cuenta {qr.accountType}: </dt><dd className="inline font-semibold">{qr.accountNumber}</dd></div>}
              {qr.idNumber && <div><dt className="inline text-muted">RUC/CI: </dt><dd className="inline font-semibold">{qr.idNumber}</dd></div>}
              <p className="pt-2 text-ink/80">{tr(qr.instructions, locale) || m.order.qrInstructions}</p>
            </dl>
          </div>
          <form onSubmit={upload} className="mt-5 grid gap-3 rounded-xl bg-white p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            <Field label={m.order.transferRef} name="transferRef" maxLength={80} />
            <div>
              <label htmlFor="receipt" className="mb-1 block text-sm font-semibold">{m.order.uploadReceipt}</label>
              <input id="receipt" name="file" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-navy file:px-3 file:py-2 file:font-semibold file:text-white" />
            </div>
            <Button loading={busy}><Upload className="size-4" aria-hidden />{m.order.submitReceipt}</Button>
          </form>
        </section>
      )}

      <section className="rounded-2xl border border-line bg-white p-5 shadow-card">
        <h2 className="mb-3 flex items-center gap-2 font-bold"><Package className="size-5 text-navy" aria-hidden />{m.order.items}</h2>
        <ul className="divide-y divide-line">
          {o.items.map((it, k) => (
            <li key={k} className="flex items-center gap-3 py-2.5">
              <span className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-soft"><Image src={safeImage(it.image)} alt="" fill sizes="48px" className="object-contain" /></span>
              <span className="flex-1 text-sm">{it.qty} × {it.name}</span>
              <span className="text-sm font-bold">{formatMoney(it.lineCents, locale)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-3 space-y-1 border-t border-line pt-3 text-sm">
          <div className="flex justify-between"><dt>{m.cart.subtotal}</dt><dd>{formatMoney(o.subtotalCents, locale)}</dd></div>
          {o.discounts.map((d) => <div key={d.label} className="flex justify-between text-wa"><dt>{d.label}</dt><dd>−{formatMoney(d.amountCents, locale)}</dd></div>)}
          <div className="flex justify-between"><dt>{m.cart.shipping}</dt><dd>{formatMoney(o.shippingCents, locale)}</dd></div>
          {o.taxCents > 0 && <div className="flex justify-between"><dt>{m.cart.taxes}</dt><dd>{formatMoney(o.taxCents, locale)}</dd></div>}
          <div className="flex justify-between text-base font-extrabold"><dt>{m.cart.total}</dt><dd>{formatMoney(o.totalCents, locale)}</dd></div>
        </dl>
      </section>
    </div>
  );
}
