import { z } from "zod";

const phone = z.string().trim().regex(/^[+\d\s()-]{7,20}$/, "Invalid phone");
const optPhone = z.union([z.literal(""), phone]).optional().default("");
const text = (max: number) => z.string().trim().max(max);

export const subscribeSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(160),
  whatsapp: optPhone,
  consent: z.literal(true),
  source: z.enum(["popup", "newsletter", "checkout"]).default("newsletter"),
  locale: z.enum(["es", "en"]).default("es"),
});

export const contactSchema = z.object({
  name: text(100).min(2),
  email: z.string().trim().email().max(160),
  phone: optPhone,
  subject: text(150).optional().default(""),
  message: text(3000).min(5),
});

export const wholesaleSchema = z.object({
  name: text(100).min(2),
  business: text(120).optional().default(""),
  email: z.string().trim().email().max(160),
  phone,
  city: text(80).optional().default(""),
  interest: text(200).optional().default(""),
  message: text(3000).min(5),
});

export const registerSchema = z.object({
  name: text(100).min(2),
  email: z.string().trim().toLowerCase().email().max(160),
  password: z.string().min(8).max(128),
  phone: optPhone,
  marketingConsent: z.boolean().optional().default(false),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1).max(128),
});

export const addressSchema = z.object({
  label: text(40).optional().default(""),
  fullName: text(100).min(2),
  phone,
  province: text(60).min(2),
  city: text(80).min(2),
  address: text(250).min(4),
  details: text(250).optional().default(""),
  postalCode: text(12).optional().default(""),
  isDefault: z.boolean().optional().default(false),
});

export const cartLineSchema = z.object({
  productId: z.string().regex(/^[a-f0-9]{24}$/i),
  variantSku: text(60).default(""),
  qty: z.number().int().min(1).max(999),
  savedForLater: z.boolean().optional(),
});

export const checkoutSchema = z.object({
  idempotencyKey: z.string().min(16).max(80),
  items: z.array(cartLineSchema).min(1).max(100),
  customer: z.object({ name: text(100).min(2), email: z.string().trim().toLowerCase().email(), phone, whatsapp: optPhone }),
  shipping: z.object({ province: text(60).min(2), city: text(80).min(2), address: text(250).min(4), details: text(250).optional().default(""), postalCode: text(12).optional().default("") }),
  shippingRuleId: z.string().regex(/^[a-f0-9]{24}$/i),
  couponCode: text(40).optional().default(""),
  notes: text(1000).optional().default(""),
  paymentMethod: z.enum(["card", "bank_qr"]),
  acceptTerms: z.literal(true),
  locale: z.enum(["es", "en"]).default("es"),
});

export const bookingSchema = z.object({
  typeId: z.string().regex(/^[a-f0-9]{24}$/i),
  name: text(100).min(2),
  email: z.string().trim().toLowerCase().email(),
  phone,
  whatsapp: optPhone,
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d{2}:\d{2}$/),
  notes: text(1000).optional().default(""),
});

export const reviewSchema = z.object({
  productId: z.string().regex(/^[a-f0-9]{24}$/i),
  rating: z.number().int().min(1).max(5),
  text: text(2000).min(3),
  image: z.string().max(200).optional().default(""),
});
