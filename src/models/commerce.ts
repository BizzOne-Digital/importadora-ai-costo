import { LocalizedString, model, Schema } from "./_shared";

export const PAYMENT_STATUSES = ["pending", "awaiting_verification", "processing", "paid", "failed", "cancelled", "refunded"] as const;
export const FULFILLMENT_STATUSES = ["unfulfilled", "preparing", "shipped", "delivered", "cancelled", "returned"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];
export type FulfillmentStatus = (typeof FULFILLMENT_STATUSES)[number];

/* ---------------- Order ---------------- */
const OrderItemSchema = new Schema({
  product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
  variantSku: { type: String, default: "" },
  sku: { type: String, required: true },
  name: { type: String, required: true },
  image: { type: String, default: "" },
  unitCents: { type: Number, required: true, min: 0 },
  qty: { type: Number, required: true, min: 1 },
  lineCents: { type: Number, required: true, min: 0 },
});

const OrderSchema = new Schema(
  {
    reference: { type: String, required: true, unique: true }, // e.g. IAC-20261125-7KQ2
    trackingToken: { type: String, required: true }, // random, required with email to track as guest
    idempotencyKey: { type: String, required: true, unique: true },
    user: { type: Schema.Types.ObjectId, ref: "User", default: null, index: true },
    customer: {
      name: { type: String, required: true },
      email: { type: String, required: true, lowercase: true, index: true },
      phone: { type: String, required: true },
      whatsapp: { type: String, default: "" },
    },
    shippingAddress: {
      province: String, city: String, address: String, details: String, postalCode: String,
    },
    notes: { type: String, default: "", maxlength: 1000 },
    items: [OrderItemSchema],
    subtotalCents: { type: Number, required: true },
    discountCents: { type: Number, default: 0 },
    shippingCents: { type: Number, default: 0 },
    taxCents: { type: Number, default: 0 },
    totalCents: { type: Number, required: true },
    discounts: [{ code: String, label: String, amountCents: Number }],
    shippingMethod: { type: String, default: "" },
    paymentMethod: { type: String, enum: ["card", "bank_qr"], required: true },
    paymentStatus: { type: String, enum: PAYMENT_STATUSES, default: "pending", index: true },
    fulfillmentStatus: { type: String, enum: FULFILLMENT_STATUSES, default: "unfulfilled", index: true },
    shipment: { carrier: String, trackingNumber: String, shippedAt: Date, deliveredAt: Date },
    locale: { type: String, default: "es" },
    termsAcceptedAt: { type: Date, required: true },
    stockReleased: { type: Boolean, default: false },
    history: [{ at: { type: Date, default: Date.now }, status: String, note: String, by: String }],
  },
  { timestamps: true },
);
OrderSchema.index({ createdAt: -1 });
export const Order = model("Order", OrderSchema);

/* ---------------- Payment ---------------- */
const PaymentSchema = new Schema(
  {
    order: { type: Schema.Types.ObjectId, ref: "Order", index: true, default: null },
    membership: { type: Schema.Types.ObjectId, ref: "Membership", default: null },
    method: { type: String, enum: ["card", "bank_qr"], required: true },
    provider: { type: String, default: "" },
    providerReference: { type: String, default: "", index: true },
    amountCents: { type: Number, required: true },
    currency: { type: String, default: "USD" },
    status: { type: String, enum: PAYMENT_STATUSES, default: "pending", index: true },
    sandbox: { type: Boolean, default: false },
    customerReference: { type: String, default: "" }, // bank transfer reference typed by customer
    verifiedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    verifiedAt: { type: Date, default: null },
    raw: { type: Schema.Types.Mixed, select: false },
  },
  { timestamps: true },
);
export const Payment = model("Payment", PaymentSchema);

/** Processed webhook event ids — guarantees idempotent handling. */
const WebhookEventSchema = new Schema(
  { provider: String, eventId: { type: String, required: true, unique: true } },
  { timestamps: true },
);
export const WebhookEvent = model("WebhookEvent", WebhookEventSchema);

/** Bank receipts live in their own collection, only readable by admins / owner. */
const PrivateReceiptSchema = new Schema(
  {
    order: { type: Schema.Types.ObjectId, ref: "Order", required: true, index: true },
    payment: { type: Schema.Types.ObjectId, ref: "Payment", required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    data: { type: Buffer, required: true, select: false },
  },
  { timestamps: true },
);
export const PrivatePaymentReceipt = model("PrivatePaymentReceipt", PrivateReceiptSchema);

/* ---------------- Shipping ---------------- */
const ShippingRuleSchema = new Schema(
  {
    name: LocalizedString,
    province: { type: String, default: "*" }, // "*" = all provinces
    cities: [{ type: String }], // empty = all cities in province
    rateCents: { type: Number, required: true, min: 0 },
    etaDays: { type: String, default: "" },
    method: { type: String, enum: ["delivery", "pickup"], default: "delivery" },
    active: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);
export const ShippingRule = model("ShippingRule", ShippingRuleSchema);

/* ---------------- Coupons & promotions ---------------- */
const CouponSchema = new Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    label: LocalizedString,
    type: { type: String, enum: ["percent", "fixed", "free_shipping"], required: true },
    value: { type: Number, default: 0 }, // percent (0-100) or cents
    scope: { type: String, enum: ["all", "products", "categories", "wholesale", "vip"], default: "all" },
    products: [{ type: Schema.Types.ObjectId, ref: "Product" }],
    categories: [{ type: Schema.Types.ObjectId, ref: "Category" }],
    minOrderCents: { type: Number, default: 0 },
    maxDiscountCents: { type: Number, default: 0 }, // 0 = no cap
    startsAt: { type: Date, default: null },
    endsAt: { type: Date, default: null },
    usageLimit: { type: Number, default: 0 }, // 0 = unlimited
    perCustomerLimit: { type: Number, default: 1 },
    usedCount: { type: Number, default: 0 },
    stackable: { type: Boolean, default: false },
    requiresAccount: { type: Boolean, default: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);
export const Coupon = model("Coupon", CouponSchema);

const CouponRedemptionSchema = new Schema(
  {
    coupon: { type: Schema.Types.ObjectId, ref: "Coupon", default: null },
    kind: { type: String, enum: ["coupon", "welcome_1", "welcome_2"], required: true },
    email: { type: String, required: true, lowercase: true },
    user: { type: Schema.Types.ObjectId, ref: "User", default: null },
    order: { type: Schema.Types.ObjectId, ref: "Order", required: true },
    amountCents: { type: Number, required: true },
    status: { type: String, enum: ["reserved", "confirmed", "released"], default: "reserved" },
  },
  { timestamps: true },
);
CouponRedemptionSchema.index({ coupon: 1, email: 1 });
// a welcome discount can be used only once per email
CouponRedemptionSchema.index(
  { kind: 1, email: 1 },
  { unique: true, partialFilterExpression: { kind: { $in: ["welcome_1", "welcome_2"] }, status: { $in: ["reserved", "confirmed"] } } },
);
export const CouponRedemption = model("CouponRedemption", CouponRedemptionSchema);

const FlashSaleSchema = new Schema(
  {
    title: LocalizedString,
    subtitle: LocalizedString,
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, required: true },
    items: [
      {
        product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
        salePriceCents: { type: Number, required: true, min: 0 },
        maxQty: { type: Number, default: 0 }, // 0 = unlimited
      },
    ],
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);
FlashSaleSchema.index({ active: 1, startsAt: 1, endsAt: 1 });
export const FlashSale = model("FlashSale", FlashSaleSchema);

/* ---------------- VIP membership ---------------- */
const MembershipPlanSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true },
    name: LocalizedString,
    priceCents: { type: Number, required: true },
    interval: { type: String, enum: ["month"], default: "month" },
    benefits: [LocalizedString],
    freeShipping: { type: Boolean, default: true },
    freeShippingScope: LocalizedString,
    discountPercent: { type: Number, default: 0 },
    // VIP free shipping applies only when the order is over minOrderCents and weighs at most maxWeightLb
    minOrderCents: { type: Number, default: 20000 },
    maxWeightLb: { type: Number, default: 10 },
    terms: LocalizedString,
    // Must stay false until the owner approves price and terms.
    active: { type: Boolean, default: false },
  },
  { timestamps: true },
);
export const MembershipPlan = model("MembershipPlan", MembershipPlanSchema);

const MembershipSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    plan: { type: Schema.Types.ObjectId, ref: "MembershipPlan", required: true },
    status: { type: String, enum: ["pending", "active", "cancelled", "expired"], default: "pending", index: true },
    billing: { type: String, enum: ["manual", "recurring"], default: "manual" },
    startsAt: Date,
    expiresAt: { type: Date, index: true },
    cancelledAt: Date,
    providerSubscriptionId: { type: String, default: "" },
  },
  { timestamps: true },
);
export const Membership = model("Membership", MembershipSchema);

const SubscriptionPaymentSchema = new Schema(
  {
    membership: { type: Schema.Types.ObjectId, ref: "Membership", required: true, index: true },
    payment: { type: Schema.Types.ObjectId, ref: "Payment", required: true },
    periodStart: Date,
    periodEnd: Date,
  },
  { timestamps: true },
);
export const SubscriptionPayment = model("SubscriptionPayment", SubscriptionPaymentSchema);
