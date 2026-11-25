import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getCardProvider } from "@/lib/payments";
import { Order, Payment, WebhookEvent } from "@/models/commerce";
import { setPaymentStatus } from "@/services/orders";

export const runtime = "nodejs";

/**
 * Card provider webhook. Signature verified by the provider adapter; events are
 * processed once (unique eventId); the server then re-checks status with the provider
 * before marking an order paid. Returns 503 until an adapter is configured.
 */
export async function POST(req: Request) {
  const provider = await getCardProvider();
  if (!provider) return NextResponse.json({ error: "Not configured" }, { status: 503 });
  const raw = await req.text();
  const evt = await provider.parseWebhook(raw, req.headers);
  if (!evt) return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  await connectDB();
  try {
    await WebhookEvent.create({ provider: provider.id, eventId: evt.eventId });
  } catch (e) {
    if ((e as { code?: number }).code === 11000) return NextResponse.json({ received: true, duplicate: true });
    throw e;
  }
  const payment = await Payment.findOne({ provider: provider.id, providerReference: evt.providerReference }).lean();
  const order = payment?.order ? await Order.findById(payment.order).select("reference totalCents").lean() : null;
  if (!payment || !order || order.reference !== evt.orderRef) return NextResponse.json({ error: "Unknown payment" }, { status: 404 });
  // Reconcile with the provider instead of trusting the webhook body alone.
  const status = await provider.getStatus(evt.providerReference);
  const map = { paid: "paid", failed: "failed", cancelled: "cancelled", refunded: "refunded", pending: null } as const;
  const next = map[status.status];
  if (next) await setPaymentStatus(String(order._id), next, `webhook:${provider.id}`, evt.eventId);
  return NextResponse.json({ received: true });
}
