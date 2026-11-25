import { z } from "zod";
import { HttpError, ok, parseJson, rateLimit, route } from "@/lib/api";
import { Order } from "@/models/commerce";
import { getSettings } from "@/services/site";

export const runtime = "nodejs";

/**
 * Guest tracking: reference + (email or tracking token). Returns minimal data only —
 * no address or phone. Rate limited against enumeration.
 */
export const POST = route({}, async (req, _c, user) => {
  await rateLimit("track", 20, 600);
  const b = await parseJson(
    req,
    z.object({ reference: z.string().trim().toUpperCase().max(40), email: z.string().trim().toLowerCase().max(160).optional(), token: z.string().max(64).optional() }),
  );
  const o = await Order.findOne({ reference: b.reference })
    .select("reference trackingToken user customer.email customer.name items.name items.qty items.lineCents items.image subtotalCents discountCents shippingCents taxCents totalCents discounts paymentMethod paymentStatus fulfillmentStatus shipment.carrier shipment.trackingNumber createdAt")
    .lean();
  const allowed =
    o && ((b.token && b.token === o.trackingToken) || (b.email && b.email === o.customer.email) || (user && o.user && String(o.user) === user.id));
  if (!o || !allowed) throw new HttpError(404, "Not found");
  const s = await getSettings();
  const showQr = o.paymentMethod === "bank_qr" && ["pending", "failed"].includes(o.paymentStatus);
  return ok({
    order: {
      reference: o.reference, createdAt: o.createdAt, items: o.items, subtotalCents: o.subtotalCents, discountCents: o.discountCents,
      shippingCents: o.shippingCents, taxCents: o.taxCents, totalCents: o.totalCents, discounts: o.discounts, paymentMethod: o.paymentMethod,
      paymentStatus: o.paymentStatus, fulfillmentStatus: o.fulfillmentStatus, shipment: o.shipment, customerFirstName: o.customer.name.split(" ")[0],
    },
    qr: showQr && s.payments.qr
      ? { bankName: s.payments.qr.bankName, accountHolder: s.payments.qr.accountHolder, accountNumber: s.payments.qr.accountNumber, accountType: s.payments.qr.accountType, idNumber: s.payments.qr.idNumber, qrImage: s.payments.qr.qrImage, instructions: s.payments.qr.instructions }
      : null,
  });
});
