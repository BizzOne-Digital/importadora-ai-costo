import { LocalizedString, model, Schema } from "./_shared";

/* ---------------- Category ---------------- */
const CategorySchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: LocalizedString,
    description: LocalizedString,
    image: { type: String, default: "" },
    parent: { type: Schema.Types.ObjectId, ref: "Category", default: null, index: true },
    order: { type: Number, default: 0 },
    visible: { type: Boolean, default: true },
  },
  { timestamps: true },
);
CategorySchema.index({ parent: 1, order: 1 });
export const Category = model("Category", CategorySchema);

/* ---------------- Brand ---------------- */
const BrandSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    description: LocalizedString,
    logo: { type: String, default: "" },
    order: { type: Number, default: 0 },
    visible: { type: Boolean, default: true },
  },
  { timestamps: true },
);
export const Brand = model("Brand", BrandSchema);

/* ---------------- Product ----------------
 * Money is stored in integer cents (USD). A product without a valid price
 * cannot be purchased; `inquiryOnly` shows "Consultar precio" instead.        */
const VariantSchema = new Schema({
  sku: { type: String, required: true, trim: true },
  name: LocalizedString, // e.g. color / size label
  color: { type: String, default: "" },
  size: { type: String, default: "" },
  priceCents: { type: Number, min: 0, default: null },
  stock: { type: Number, min: 0, default: 0 },
  weightLb: { type: Number, min: 0, default: null }, // overrides product weight when set
  image: { type: String, default: "" },
});

const WholesaleTierSchema = new Schema({
  minQty: { type: Number, required: true, min: 2 },
  priceCents: { type: Number, required: true, min: 0 },
});

const ProductSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    sku: { type: String, required: true, unique: true, trim: true },
    name: LocalizedString,
    shortDescription: LocalizedString,
    description: LocalizedString,
    specifications: LocalizedString,
    usage: LocalizedString,
    keywords: [{ type: String, trim: true }],
    images: [{ type: String }],
    category: { type: Schema.Types.ObjectId, ref: "Category", index: true },
    subcategory: { type: Schema.Types.ObjectId, ref: "Category", default: null, index: true },
    brand: { type: Schema.Types.ObjectId, ref: "Brand", default: null, index: true },
    priceCents: { type: Number, min: 0, default: null },
    compareAtCents: { type: Number, min: 0, default: null },
    wholesaleTiers: [WholesaleTierSchema],
    stock: { type: Number, min: 0, default: 0 },
    weightLb: { type: Number, min: 0, default: 0 }, // shipping weight in pounds (0 = unknown)
    lowStockThreshold: { type: Number, default: 5 },
    variants: [VariantSchema],
    inquiryOnly: { type: Boolean, default: false },
    featured: { type: Boolean, default: false, index: true },
    isWholesale: { type: Boolean, default: false },
    related: [{ type: Schema.Types.ObjectId, ref: "Product" }],
    bundle: [{ type: Schema.Types.ObjectId, ref: "Product" }],
    status: { type: String, enum: ["draft", "published", "archived"], default: "draft", index: true },
    publishedAt: { type: Date, default: null },
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
    salesCount: { type: Number, default: 0, index: true },
    seo: { title: LocalizedString, description: LocalizedString },
  },
  { timestamps: true },
);
ProductSchema.index({ status: 1, publishedAt: -1 });
ProductSchema.index({ status: 1, priceCents: 1 });
ProductSchema.index({ status: 1, salesCount: -1 });
ProductSchema.index({ "variants.sku": 1 }, { sparse: true });
ProductSchema.index(
  { "name.es": "text", "name.en": "text", keywords: "text", sku: "text", "shortDescription.es": "text", "description.es": "text" },
  { weights: { "name.es": 10, "name.en": 8, sku: 10, keywords: 6, "shortDescription.es": 2 }, name: "product_search", default_language: "spanish" },
);
export const Product = model("Product", ProductSchema);

/* ---------------- Reviews ---------------- */
const ReviewSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true, index: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    authorName: { type: String, required: true },
    rating: { type: Number, min: 1, max: 5, required: true },
    text: { type: String, maxlength: 2000, default: "" },
    image: { type: String, default: "" },
    verifiedPurchase: { type: Boolean, default: false }, // set by the server only
    status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending", index: true },
    reported: { type: Boolean, default: false },
  },
  { timestamps: true },
);
ReviewSchema.index({ product: 1, user: 1 }, { unique: true });
export const Review = model("Review", ReviewSchema);

/* ---------------- Inventory movements ---------------- */
const InventoryMovementSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true, index: true },
    variantSku: { type: String, default: "" },
    delta: { type: Number, required: true },
    reason: { type: String, enum: ["order", "cancel", "adjustment", "restock", "return"], required: true },
    note: { type: String, default: "" },
    order: { type: Schema.Types.ObjectId, ref: "Order", default: null },
    by: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true },
);
export const InventoryMovement = model("InventoryMovement", InventoryMovementSchema);
