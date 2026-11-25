import "server-only";
import mongoose from "mongoose";
import { randomBytes } from "node:crypto";
import { revalidateTag } from "next/cache";
import { Product, InventoryMovement } from "@/models/catalog";
import { Order, Payment, CouponRedemption, Coupon, type PaymentStatus, type FulfillmentStatus } from "@/models/commerce";
import { User } from "@/models/users";
import { HttpError } from "@/lib/api";
import { formatMoney, type Locale } from "@/lib/format";
import { sendMail, notifyAdmin, templates } from "@/lib/email";
import { TAGS } from "@/config/site";
import { getSettings } from "./site";
import { quote, type Line } from "./pricing";

const ALPH = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function makeReference() {
  const d = new Date().toLocaleDateString("en-CA", { timeZone: "America/Guayaquil" }).replace(/-/g, "");
  const r = Array.from(randomBytes(5), (b) => ALPH[b % ALPH.length]).join("");
  return `IAC-${d}-${r}`;
}

type CreateInput = {
  idempotencyKey: string;
  items: Line[];
  customer: { name: string; email: string; phone: string; whatsapp?: string };
  shipping: { province: string; city: string; address: string; details?: string; postalCode?: string };
  shippingRuleId: string;
  couponCode?: string;
  notes?: string;
  paymentMethod: "card" | "bank_qr";
  locale: Locale;
  userId: string | null;
};

/**
 * Create an order atomically:
 *  - idempotent (same key returns the existing order)
 *  - re-prices everything server-side
 *  - decrements stock with conditional updates inside a transaction
 *  - reserves discount redemptions (unique index prevents double welcome use)
 */
export async function createOrder(input: CreateInput) {
  const existing = await Order.findOne({ idempotencyKey: input.idempotencyKey }).select("reference trackingToken paymentMethod totalCents").lean();
  if (existing) return existing;

  const settings = await getSettings();
  if (input.paymentMethod === "bank_qr" && !settings.payments.qrEnabled) throw new HttpError(400, "Payment method not available");
  if (input.paymentMethod === "card" && !settings.payments.cardEnabled) throw new HttpError(400, "Payment method not available");

  const q = await quote({
    lines: input.items, locale: input.locale, email: input.customer.email, userId: input.userId,
    couponCode: input.couponCode, shippingRuleId: input.shippingRuleId, province: input.shipping.province, city: input.shipping.city,
  });
  const bad = q.lines.filter((l) => !l.available || l.reason === "qty_reduced");
  if (bad.length) throw new HttpError(409, "Some items changed. Please review your cart.", { lines: bad.map((b) => ({ productId: b.productId, variantSku: b.variantSku, reason: b.reason, stock: b.stock })) });
  if (q.shippingCents == null) throw new HttpError(400, "Shipping is not available for this address");
  if (input.couponCode && q.couponError) throw new HttpError(400, q.couponError);

  const session = await mongoose.startSession();
  try {
    let orderId = "";
    let reference = "";
    const trackingToken = randomBytes(16).toString("hex");
    await session.withTransaction(async () => {
      for (const l of q.lines) {
        const filter = l.variantSku
          ? { _id: l.productId, variants: { $elemMatch: { sku: l.variantSku, stock: { $gte: l.qty } } } }
          : { _id: l.productId, stock: { $gte: l.qty } };
        const update = l.variantSku ? { $inc: { "variants.$.stock": -l.qty, salesCount: l.qty } } : { $inc: { stock: -l.qty, salesCount: l.qty } };
        const r = await Product.updateOne(filter, update, { session });
        if (r.modifiedCount !== 1) throw new HttpError(409, "Insufficient stock", { productId: l.productId });
      }
      reference = makeReference();
      const [order] = await Order.create(
        [{
          reference, trackingToken, idempotencyKey: input.idempotencyKey, user: input.userId, customer: input.customer,
          shippingAddress: input.shipping, notes: input.notes ?? "",
          items: q.lines.map((l) => ({ product: l.productId, variantSku: l.variantSku, sku: l.sku, name: l.name, image: l.image, unitCents: l.unitCents, qty: l.qty, lineCents: l.lineCents })),
          subtotalCents: q.subtotalCents, discountCents: q.discountCents, shippingCents: q.shippingCents, taxCents: q.taxCents, totalCents: q.totalCents,
          discounts: q.discounts.map((d) => ({ code: d.code, label: d.label, amountCents: d.amountCents })),
          shippingMethod: input.shippingRuleId, paymentMethod: input.paymentMethod,
          paymentStatus: "pending", locale: input.locale, termsAcceptedAt: new Date(),
          history: [{ status: "created", note: "Order placed" }],
        }],
        { session },
      );
      orderId = String(order._id);
      await InventoryMovement.insertMany(
        q.lines.map((l) => ({ product: l.productId, variantSku: l.variantSku, delta: -l.qty, reason: "order", order: order._id })),
        { session },
      );
      for (const d of q.discounts) {
        await CouponRedemption.create([{ coupon: d.couponId ?? null, kind: d.kind, email: input.customer.email, user: input.userId, order: order._id, amountCents: d.amountCents }], { session });
        if (d.couponId) {
          const c = await Coupon.updateOne({ _id: d.couponId, $or: [{ usageLimit: 0 }, { $expr: { $lt: ["$usedCount", "$usageLimit"] } }] }, { $inc: { usedCount: 1 } }, { session });
          if (c.modifiedCount !== 1) throw new HttpError(409, "Coupon usage limit reached");
        }
      }
      await Payment.create([{ order: order._id, method: input.paymentMethod, amountCents: q.totalCents, status: "pending" }], { session });
    });

    revalidateTag(TAGS.products, "max");
    const t = templates.orderPlaced(input.locale, reference, formatMoney(q.totalCents, input.locale));
    void sendMail(input.customer.email, t.s, t.lines, { label: t.cta, href: `/track-order?ref=${reference}&t=${trackingToken}` });
    void notifyAdmin(`Nuevo pedido ${reference}`, `${input.customer.name} — ${formatMoney(q.totalCents, "es")} — ${input.paymentMethod}`, `/admin/orders/${orderId}`);
    return { _id: orderId, reference, trackingToken, paymentMethod: input.paymentMethod, totalCents: q.totalCents };
  } finally {
    await session.endSession();
  }
}

/** Return stock and release discount reservations (cancel / failed payment). Idempotent via `stockReleased`. */
export async function releaseOrder(orderId: string, reason: "cancel" | "return" = "cancel") {
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const o = await Order.findOneAndUpdate({ _id: orderId, stockReleased: false }, { stockReleased: true }, { session, returnDocument: "after" });
      if (!o) return;
      for (const it of o.items) {
        if (it.variantSku) await Product.updateOne({ _id: it.product, "variants.sku": it.variantSku }, { $inc: { "variants.$.stock": it.qty, salesCount: -it.qty } }, { session });
        else await Product.updateOne({ _id: it.product }, { $inc: { stock: it.qty, salesCount: -it.qty } }, { session });
        await InventoryMovement.create([{ product: it.product, variantSku: it.variantSku, delta: it.qty, reason, order: o._id }], { session });
      }
      const reds = await CouponRedemption.find({ order: o._id, status: { $ne: "released" } }).session(session);
      for (const r of reds) {
        r.status = "released";
        await r.save({ session });
        if (r.coupon) await Coupon.updateOne({ _id: r.coupon }, { $inc: { usedCount: -1 } }, { session });
      }
    });
    revalidateTag(TAGS.products, "max");
  } finally {
    await session.endSession();
  }
}

const STATUS_ES: Record<string, string> = { paid: "Pagado", failed: "Fallido", cancelled: "Cancelado", refunded: "Reembolsado", awaiting_verification: "En verificación", shipped: "Enviado", delivered: "Entregado", preparing: "En preparación" };

/** Payment status transition; only server code (admin verification, verified webhook) may call this. */
export async function setPaymentStatus(orderId: string, status: PaymentStatus, by: string, note = "") {
  const o = await Order.findById(orderId);
  if (!o) throw new HttpError(404, "Order not found");
  if (o.paymentStatus === status) return o;
  if (o.paymentStatus === "paid" && !["refunded"].includes(status)) throw new HttpError(409, "Order already paid");
  o.paymentStatus = status;
  o.history.push({ at: new Date(), status: `payment:${status}`, note, by });
  await o.save();
  await Payment.updateOne({ order: o._id }, { status, ...(status === "paid" ? { verifiedAt: new Date() } : {}) });
  if (status === "paid") {
    await CouponRedemption.updateMany({ order: o._id, status: "reserved" }, { status: "confirmed" });
    if (o.user) await User.updateOne({ _id: o.user }, { $inc: { completedOrders: 1 } });
  }
  if (["failed", "cancelled"].includes(status)) await releaseOrder(orderId);
  const t = templates.orderStatus(o.locale as Locale, o.reference, o.locale === "es" ? STATUS_ES[status] ?? status : status);
  void sendMail(o.customer.email, t.s, t.lines);
  return o;
}

export async function setFulfillmentStatus(orderId: string, status: FulfillmentStatus, by: string, shipment?: { carrier?: string; trackingNumber?: string }) {
  const o = await Order.findById(orderId);
  if (!o) throw new HttpError(404, "Order not found");
  o.fulfillmentStatus = status;
  if (shipment) o.shipment = { ...o.shipment, ...shipment, ...(status === "shipped" ? { shippedAt: new Date() } : {}) };
  if (status === "delivered") o.shipment = { ...o.shipment, deliveredAt: new Date() };
  o.history.push({ at: new Date(), status: `fulfillment:${status}`, note: shipment?.trackingNumber ?? "", by });
  await o.save();
  if (status === "cancelled") {
    if (o.paymentStatus !== "paid") await setPaymentStatus(orderId, "cancelled", by);
    else await releaseOrder(orderId);
  }
  if (status === "returned") await releaseOrder(orderId, "return");
  const t = templates.orderStatus(o.locale as Locale, o.reference, o.locale === "es" ? STATUS_ES[status] ?? status : status);
  void sendMail(o.customer.email, t.s, t.lines);
  return o;
}
