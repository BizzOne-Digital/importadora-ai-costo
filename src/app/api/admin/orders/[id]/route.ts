import { z } from "zod";
import { HttpError, ok, parseJson, route, audit } from "@/lib/api";
import { setFulfillmentStatus, setPaymentStatus } from "@/services/orders";
import { Order, Payment, FULFILLMENT_STATUSES } from "@/models/commerce";
import { invalidate } from "@/lib/admin";

export const runtime = "nodejs";

const schema = z.object({
  payment: z.enum(["paid", "failed", "refunded", "cancelled"]).optional(),
  fulfillment: z.enum(FULFILLMENT_STATUSES).optional(),
  carrier: z.string().max(80).optional(),
  trackingNumber: z.string().max(80).optional(),
  note: z.string().max(300).optional(),
});

export const PATCH = route<{ params: Promise<{ id: string }> }>({ auth: "staff" }, async (req, ctx, user) => {
  const { id } = await ctx.params;
  if (!/^[a-f0-9]{24}$/i.test(id)) throw new HttpError(404, "Not found");
  const b = await parseJson(req, schema);
  const o = await Order.findById(id).select("paymentMethod paymentStatus").lean();
  if (!o) throw new HttpError(404, "Not found");

  if (b.payment) {
    // Card payments are only confirmed by the provider webhook; admins can only verify bank/QR transfers manually.
    if (b.payment === "paid" && o.paymentMethod !== "bank_qr") throw new HttpError(409, "Card payments are confirmed by the provider webhook");
    if (b.payment === "paid" && !b.note?.trim()) throw new HttpError(400, "Verification note required");
    if (b.payment === "refunded" && user?.role !== "admin") throw new HttpError(403, "Only admins can register refunds");
    await setPaymentStatus(id, b.payment, user!.email, b.note ?? "");
    if (b.payment === "paid") await Payment.updateOne({ order: id }, { verifiedBy: user!.id, verifiedAt: new Date() });
  }
  if (b.fulfillment) {
    if (b.fulfillment === "shipped" && (await Order.findById(id).select("paymentStatus").lean())?.paymentStatus !== "paid") throw new HttpError(409, "Order is not paid");
    await setFulfillmentStatus(id, b.fulfillment, user!.email, { carrier: b.carrier, trackingNumber: b.trackingNumber });
  }
  invalidate(["products"]);
  await audit(user, "order.update", "Order", id, { payment: b.payment, fulfillment: b.fulfillment });
  return ok();
});
