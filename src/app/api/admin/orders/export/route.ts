import { route } from "@/lib/api";
import { Order, PAYMENT_STATUSES, FULFILLMENT_STATUSES } from "@/models/commerce";

export const runtime = "nodejs";

const cell = (v: unknown) => {
  let s = String(v ?? "");
  if (/^[=+\-@]/.test(s)) s = `'${s}`; // prevent CSV formula injection
  return `"${s.replace(/"/g, '""')}"`;
};

export const GET = route({ auth: "staff", csrf: false }, async (req) => {
  const sp = new URL(req.url).searchParams;
  const filter: Record<string, unknown> = {};
  const p = sp.get("payment"), f = sp.get("fulfillment");
  if (p && (PAYMENT_STATUSES as readonly string[]).includes(p)) filter.paymentStatus = p;
  if (f && (FULFILLMENT_STATUSES as readonly string[]).includes(f)) filter.fulfillmentStatus = f;
  const orders = await Order.find(filter).sort({ createdAt: -1 }).limit(5000).lean();
  const head = ["reference", "date", "name", "email", "phone", "province", "city", "items", "subtotal", "discount", "shipping", "tax", "total", "method", "payment", "fulfillment", "tracking"];
  const rows = orders.map((o) => [
    o.reference, new Date(o.createdAt).toISOString(), o.customer.name, o.customer.email, o.customer.phone, o.shippingAddress?.province, o.shippingAddress?.city,
    o.items.map((i: { qty: number; sku: string }) => `${i.qty}x ${i.sku}`).join(" | "), o.subtotalCents / 100, o.discountCents / 100, o.shippingCents / 100, o.taxCents / 100, o.totalCents / 100,
    o.paymentMethod, o.paymentStatus, o.fulfillmentStatus, o.shipment?.trackingNumber,
  ].map(cell).join(","));
  const csv = "﻿" + [head.join(","), ...rows].join("\r\n");
  return new Response(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="pedidos-${Date.now()}.csv"`, "Cache-Control": "no-store" } });
});
