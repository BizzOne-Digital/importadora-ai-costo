import { model, Schema } from "./_shared";

/** Customers and staff share one collection; `role` controls admin access. */
const AddressSchema = new Schema({
  label: { type: String, default: "" },
  fullName: { type: String, required: true },
  phone: { type: String, required: true },
  province: { type: String, required: true },
  city: { type: String, required: true },
  address: { type: String, required: true },
  details: { type: String, default: "" },
  postalCode: { type: String, default: "" },
  isDefault: { type: Boolean, default: false },
});

const UserSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    name: { type: String, required: true, trim: true },
    phone: { type: String, default: "" },
    whatsapp: { type: String, default: "" },
    role: { type: String, enum: ["customer", "staff", "admin"], default: "customer", index: true },
    status: { type: String, enum: ["active", "suspended"], default: "active" },
    emailVerified: { type: Boolean, default: false },
    locale: { type: String, enum: ["es", "en"], default: "es" },
    addresses: [AddressSchema],
    marketingConsent: { type: Boolean, default: false },
    completedOrders: { type: Number, default: 0 },
  },
  { timestamps: true },
);
export const User = model("User", UserSchema);

/** Server-side sessions; cookie holds only a random token, DB stores its SHA-256. */
const SessionSchema = new Schema(
  {
    tokenHash: { type: String, required: true, unique: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    expiresAt: { type: Date, required: true },
    userAgent: { type: String, default: "" },
  },
  { timestamps: true },
);
SessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export const Session = model("Session", SessionSchema);

/** One-time tokens for password reset / email verification. */
const TokenSchema = new Schema(
  {
    tokenHash: { type: String, required: true, unique: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    purpose: { type: String, enum: ["reset", "verify"], required: true },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true },
);
TokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export const AuthToken = model("AuthToken", TokenSchema);

/** Fixed-window rate limiting stored in Mongo so it works across serverless instances. */
const RateLimitSchema = new Schema({
  key: { type: String, required: true, unique: true },
  count: { type: Number, default: 0 },
  resetAt: { type: Date, required: true },
});
RateLimitSchema.index({ resetAt: 1 }, { expireAfterSeconds: 0 });
export const RateLimit = model("RateLimit", RateLimitSchema);

const AuditLogSchema = new Schema(
  {
    actor: { type: Schema.Types.ObjectId, ref: "User", default: null },
    action: { type: String, required: true },
    entity: { type: String, required: true },
    entityId: { type: String, default: "" },
    meta: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true },
);
AuditLogSchema.index({ createdAt: -1 });
export const AuditLog = model("AuditLog", AuditLogSchema);

const WishlistSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    products: [{ type: Schema.Types.ObjectId, ref: "Product" }],
  },
  { timestamps: true },
);
export const Wishlist = model("Wishlist", WishlistSchema);

const CartSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    items: [
      {
        product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
        variantSku: { type: String, default: "" },
        qty: { type: Number, min: 1, max: 999, required: true },
        savedForLater: { type: Boolean, default: false },
      },
    ],
  },
  { timestamps: true },
);
export const Cart = model("Cart", CartSchema);
