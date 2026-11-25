import { HttpError, ok, rateLimit, route } from "@/lib/api";
import { sniffImage } from "@/lib/uploads";
import { Order, Payment, PrivatePaymentReceipt } from "@/models/commerce";
import { notifyAdmin } from "@/lib/email";

export const runtime = "nodejs";
const MAX = 4 * 1024 * 1024; // below the serverless body limit

/**
 * Bank transfer / QR receipt. Stored privately (never a public URL). Moves the payment to
 * "awaiting_verification"; only an admin can mark it paid after independent verification.
 */
export const POST = route({}, async (req, _c, user) => {
  await rateLimit("receipt", 10, 3600);
  const form = await req.formData().catch(() => null);
  if (!form) throw new HttpError(400, "Invalid form");
  const reference = String(form.get("reference") ?? "").toUpperCase().slice(0, 40);
  const token = String(form.get("token") ?? "").slice(0, 64);
  const transferRef = String(form.get("transferRef") ?? "").trim().slice(0, 80);
  const file = form.get("file");

  const o = await Order.findOne({ reference });
  const owner = user && o?.user && String(o.user) === user.id;
  if (!o || (o.trackingToken !== token && !owner)) throw new HttpError(404, "Not found");
  if (o.paymentMethod !== "bank_qr" || !["pending", "failed", "awaiting_verification"].includes(o.paymentStatus)) throw new HttpError(409, "Receipt not accepted for this order");
  const hasFile = file instanceof File && file.size > 0;
  if (!transferRef && !hasFile) throw new HttpError(400, "Provide a receipt image or reference");

  const payment = await Payment.findOne({ order: o._id });
  if (!payment) throw new HttpError(500, "Payment missing");
  if (hasFile) {
    if (file.size > MAX) throw new HttpError(413, "Max 4MB");
    const buf = Buffer.from(await file.arrayBuffer());
    const mime = sniffImage(buf) ?? (buf.subarray(0, 4).toString("ascii") === "%PDF" ? "application/pdf" : null);
    if (!mime) throw new HttpError(415, "Only images or PDF");
    await PrivatePaymentReceipt.create({ order: o._id, payment: payment._id, mimeType: mime, size: buf.length, data: buf });
  }
  if (transferRef) payment.customerReference = transferRef;
  payment.status = "awaiting_verification";
  await payment.save();
  o.paymentStatus = "awaiting_verification";
  o.history.push({ at: new Date(), status: "payment:awaiting_verification", note: "Customer submitted receipt", by: "customer" });
  await o.save();
  void notifyAdmin(`Comprobante recibido ${o.reference}`, `Verificar transferencia. Ref cliente: ${transferRef || "—"}`, `/admin/orders/${o._id}`);
  return ok();
});
