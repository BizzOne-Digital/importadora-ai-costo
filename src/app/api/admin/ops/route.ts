import { z } from "zod";
import { HttpError, ok, parseJson, route, audit, objectId } from "@/lib/api";
import { invalidate, isUploadReferenced, cleanupRemovedImages } from "@/lib/admin";
import { Product, Review, InventoryMovement } from "@/models/catalog";
import { Membership, MembershipPlan } from "@/models/commerce";
import { User, Session } from "@/models/users";
import { Booking, BookingAvailability, ContactMessage, WholesaleInquiry, Subscriber, SiteSettings, StoredUpload } from "@/models/content";
import { recomputeRating } from "@/services/reviews";
import { sendMail, templates } from "@/lib/email";

export const runtime = "nodejs";

const l10n = z.object({ es: z.string().max(5000).default(""), en: z.string().max(5000).default("") });
const img = z.string().max(500).refine((u) => u === "" || u.startsWith("/api/uploads/") || u.startsWith("/images/") || u.startsWith("https://"), "Invalid image URL");

const schema = z.discriminatedUnion("op", [
  z.object({ op: z.literal("inventory.adjust"), productId: objectId, variantSku: z.string().max(60).default(""), delta: z.number().int().min(-100000).max(100000), reason: z.enum(["adjustment", "restock", "return"]), note: z.string().max(300).default("") }),
  z.object({ op: z.literal("review.moderate"), id: objectId, action: z.enum(["approved", "rejected", "delete"]) }),
  z.object({ op: z.literal("booking.status"), id: objectId, status: z.enum(["pending", "confirmed", "completed", "cancelled"]) }),
  z.object({ op: z.literal("membership.set"), id: objectId, action: z.enum(["activate", "renew", "cancel", "expire"]), months: z.number().int().min(1).max(12).default(1) }),
  z.object({ op: z.literal("customer.status"), id: objectId, status: z.enum(["active", "suspended"]) }),
  z.object({ op: z.literal("lead.status"), kind: z.enum(["contact", "wholesale", "subscriber"]), id: objectId, status: z.string().max(20) }),
  z.object({ op: z.literal("availability.save"), weekdays: z.array(z.number().int().min(0).max(6)).max(7), open: z.string().regex(/^\d{2}:\d{2}$/), close: z.string().regex(/^\d{2}:\d{2}$/), blockedDates: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).max(366), capacityPerSlot: z.number().int().min(1).max(20) }),
  z.object({ op: z.literal("media.delete"), id: objectId }),
  z.object({
    op: z.literal("settings.save"),
    logo: img.default(""), favicon: img.default(""),
    contact: z.object({ email: z.string().max(160), phone: z.string().max(30), whatsapp: z.string().max(30), whatsappMessage: l10n, address: z.string().max(300), mapUrl: z.string().max(1000).refine((u) => u === "" || u.startsWith("https://www.google.com/maps"), "Only Google Maps embed URLs") }),
    hours: l10n,
    social: z.object({ tiktok: z.string().max(300), instagram: z.string().max(300), facebook: z.string().max(300) }),
    shipping: z.object({ freeThresholdCents: z.number().int().min(0), vipFreeShipping: z.boolean(), taxPercent: z.number().min(0).max(30) }),
    payments: z.object({
      cardEnabled: z.boolean(), qrEnabled: z.boolean(),
      qr: z.object({ bankName: z.string().max(80), accountHolder: z.string().max(120), accountNumber: z.string().max(40), accountType: z.string().max(40), idNumber: z.string().max(20), qrImage: img, instructions: l10n }),
    }),
    welcomePopup: z.object({ enabled: z.boolean(), firstPercent: z.number().min(0).max(50), secondPercent: z.number().min(0).max(50) }),
    seo: z.object({ title: l10n, description: l10n, ogImage: img.default("") }),
  }),
]);

export const POST = route({ auth: "staff" }, async (req, _c, user) => {
  const b = await parseJson(req, schema);
  const adminOnly = ["settings.save", "customer.status", "membership.set", "media.delete"];
  if (adminOnly.includes(b.op) && user?.role !== "admin") throw new HttpError(403, "Forbidden");

  switch (b.op) {
    case "inventory.adjust": {
      const filter = b.variantSku ? { _id: b.productId, variants: { $elemMatch: { sku: b.variantSku, stock: { $gte: -b.delta } } } } : { _id: b.productId, stock: { $gte: -b.delta } };
      const update = b.variantSku ? { $inc: { "variants.$.stock": b.delta } } : { $inc: { stock: b.delta } };
      const r = await Product.updateOne(filter, update);
      if (r.matchedCount !== 1) throw new HttpError(409, "Stock cannot go below zero or product/variant not found");
      await InventoryMovement.create({ product: b.productId, variantSku: b.variantSku, delta: b.delta, reason: b.reason, note: b.note, by: user!.id });
      invalidate(["products"]);
      break;
    }
    case "review.moderate": {
      const r = await Review.findById(b.id);
      if (!r) throw new HttpError(404, "Not found");
      if (b.action === "delete") {
        await r.deleteOne();
        if (r.image) await cleanupRemovedImages([r.image], []);
      } else {
        r.status = b.action;
        await r.save();
      }
      await recomputeRating(String(r.product));
      break;
    }
    case "booking.status": {
      const bk = await Booking.findByIdAndUpdate(b.id, { status: b.status }, { returnDocument: "after" }).lean();
      if (!bk) throw new HttpError(404, "Not found");
      const when = bk.startsAt.toLocaleString("es-EC", { timeZone: "America/Guayaquil" });
      const t = templates.booking("es", when, { pending: "pendiente", confirmed: "confirmada", completed: "completada", cancelled: "cancelada" }[b.status]);
      if (b.status !== "completed") void sendMail(bk.email, t.s, t.lines);
      break;
    }
    case "membership.set": {
      const mem = await Membership.findById(b.id);
      if (!mem) throw new HttpError(404, "Not found");
      const now = new Date();
      if (b.action === "activate" || b.action === "renew") {
        const plan = await MembershipPlan.findById(mem.plan).lean();
        if (!plan?.active) throw new HttpError(409, "Plan is not active (owner approval required)");
        const base = mem.expiresAt && mem.expiresAt > now ? mem.expiresAt : now;
        const exp = new Date(base);
        exp.setMonth(exp.getMonth() + b.months);
        mem.status = "active";
        mem.startsAt ??= now;
        mem.expiresAt = exp;
        mem.cancelledAt = undefined;
      } else if (b.action === "cancel") {
        mem.cancelledAt = now;
        if (mem.status === "pending") mem.status = "cancelled";
      } else mem.status = "expired";
      await mem.save();
      const u = await User.findById(mem.user).select("email locale").lean();
      if (u) { const t = templates.membership((u.locale as "es" | "en") ?? "es", mem.status, mem.expiresAt?.toISOString().slice(0, 10)); void sendMail(u.email, t.s, t.lines); }
      break;
    }
    case "customer.status": {
      if (b.id === user!.id) throw new HttpError(400, "You cannot change your own status");
      await User.updateOne({ _id: b.id, role: "customer" }, { status: b.status });
      if (b.status === "suspended") await Session.deleteMany({ user: b.id });
      break;
    }
    case "lead.status": {
      const allowed = { contact: ["new", "read", "archived"], wholesale: ["new", "contacted", "closed"], subscriber: ["active", "inactive"] }[b.kind];
      if (!allowed.includes(b.status)) throw new HttpError(400, "Invalid status");
      if (b.kind === "contact") await ContactMessage.updateOne({ _id: b.id }, { status: b.status });
      if (b.kind === "wholesale") await WholesaleInquiry.updateOne({ _id: b.id }, { status: b.status });
      if (b.kind === "subscriber") await Subscriber.updateOne({ _id: b.id }, { active: b.status === "active" });
      break;
    }
    case "availability.save": {
      const { op: _op, ...rest } = b;
      await BookingAvailability.updateOne({ key: "main" }, rest, { upsert: true });
      break;
    }
    case "media.delete": {
      const f = await StoredUpload.findById(b.id).select("folder filename").lean();
      if (!f) throw new HttpError(404, "Not found");
      const url = `/api/uploads/${f.folder}/${f.filename}`;
      if (await isUploadReferenced(url)) throw new HttpError(409, "Image is still in use");
      await StoredUpload.deleteOne({ _id: b.id });
      break;
    }
    case "settings.save": {
      const { op: _op, ...rest } = b;
      const before = await SiteSettings.findOne({ key: "main" }).lean();
      await SiteSettings.updateOne({ key: "main" }, rest, { upsert: true });
      await cleanupRemovedImages(
        [before?.logo, before?.favicon, before?.payments?.qr?.qrImage, before?.seo?.ogImage].filter(Boolean) as string[],
        [rest.logo, rest.favicon, rest.payments.qr.qrImage, rest.seo.ogImage].filter(Boolean),
      );
      invalidate(["settings", "home"]);
      break;
    }
  }
  await audit(user, b.op, "ops", "id" in b ? String(b.id) : "");
  return ok();
});
