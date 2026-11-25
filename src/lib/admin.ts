import "server-only";
import type { Model } from "mongoose";
import { revalidateTag } from "next/cache";
import { RESOURCES, type Field, type Resource } from "@/config/admin-resources";
import { HttpError } from "./api";
import { slugify } from "./format";
import { deleteUploadByUrl } from "./uploads";
import * as catalog from "@/models/catalog";
import * as commerce from "@/models/commerce";
import * as content from "@/models/content";

const MODELS: Record<string, Model<unknown>> = {
  Product: catalog.Product, Category: catalog.Category, Brand: catalog.Brand,
  Coupon: commerce.Coupon, FlashSale: commerce.FlashSale, ShippingRule: commerce.ShippingRule, MembershipPlan: commerce.MembershipPlan,
  HeroSlide: content.HeroSlide, PromotionalBanner: content.PromotionalBanner, BlogPost: content.BlogPost, FAQ: content.FAQ,
  Testimonial: content.Testimonial, TeamMember: content.TeamMember, PageContent: content.PageContent, BookingType: content.BookingType,
} as never;

export function getResource(key: string): { res: Resource; model: Model<unknown> } {
  const res = RESOURCES[key];
  if (!res) throw new HttpError(404, "Unknown resource");
  return { res, model: MODELS[res.model] };
}

const OID = /^[a-f0-9]{24}$/i;
const str = (v: unknown, max = 20000) => (v == null ? "" : String(v).slice(0, max).trim());
const UPLOAD_OR_HTTP = (u: string) => u === "" || u.startsWith("/api/uploads/") || u.startsWith("/images/") || u.startsWith("https://");

function getPath(obj: Record<string, unknown>, path: string): unknown {
  return path.split(".").reduce<unknown>((o, k) => (o && typeof o === "object" ? (o as Record<string, unknown>)[k] : undefined), obj);
}
function setPath(obj: Record<string, unknown>, path: string, v: unknown) {
  const ks = path.split(".");
  let o = obj;
  for (const k of ks.slice(0, -1)) o = (o[k] ??= {}) as Record<string, unknown>;
  o[ks[ks.length - 1]] = v;
}

/** Coerce + validate one field value. Unknown keys are never copied (whitelist). */
function coerce(f: Field, v: unknown): unknown {
  const req = (empty: boolean) => { if (f.required && empty) throw new HttpError(400, `${f.label} es obligatorio`); };
  switch (f.type) {
    case "text": case "textarea": { const s = str(v); req(!s); return s; }
    case "slug": { const s = slugify(str(v)); req(!s); return s; }
    case "l10n": case "l10nArea": {
      const o = (v ?? {}) as { es?: unknown; en?: unknown };
      const r = { es: str(o.es), en: str(o.en) };
      req(!r.es);
      return r;
    }
    case "number": { if (v === "" || v == null) { req(true); return f.default ?? 0; } const n = Number(v); if (!Number.isFinite(n)) throw new HttpError(400, `${f.label} inválido`); return n; }
    case "money": {
      if (v === "" || v == null) { req(true); return null; }
      const n = Math.round(Number(v));
      if (!Number.isFinite(n) || n < 0) throw new HttpError(400, `${f.label} inválido`);
      return n;
    }
    case "boolean": return v === true || v === "true" || v === "on";
    case "select": { const s = str(v) || (f.default as string) || ""; req(!s); if (s && f.options && !f.options.some((o) => o.value === s)) throw new HttpError(400, `${f.label} inválido`); return s; }
    case "date": { if (!v) { req(true); return null; } const d = new Date(String(v)); if (Number.isNaN(d.getTime())) throw new HttpError(400, `${f.label} inválida`); return d; }
    case "image": { const s = str(v, 500); if (!UPLOAD_OR_HTTP(s)) throw new HttpError(400, "URL de imagen no permitida"); req(!s); return s; }
    case "images": return (Array.isArray(v) ? v : []).map((x) => str(x, 500)).filter((x) => x && UPLOAD_OR_HTTP(x)).slice(0, 20);
    case "ref": { const s = str(v); if (s && !OID.test(s)) throw new HttpError(400, `${f.label} inválido`); req(!s); return s || null; }
    case "refs": return (Array.isArray(v) ? v : []).map((x) => str(x)).filter((x) => OID.test(x)).slice(0, 100);
    case "tags": return (Array.isArray(v) ? v : str(v).split(",")).map((x) => str(x, 80)).filter(Boolean).slice(0, 50);
    case "array": return (Array.isArray(v) ? v : []).slice(0, 100).map((item) => buildDoc(f.fields ?? [], (item ?? {}) as Record<string, unknown>));
  }
}

export function buildDoc(fields: Field[], body: Record<string, unknown>) {
  const out: Record<string, unknown> = {};
  for (const f of fields) setPath(out, f.name, coerce(f, getPath(body, f.name)));
  return out;
}

/** Collect every upload URL referenced by a document (for cleanup on replace/delete). */
export function collectImages(fields: Field[], doc: Record<string, unknown> | null): string[] {
  if (!doc) return [];
  const out: string[] = [];
  for (const f of fields) {
    const v = getPath(doc, f.name);
    if (f.type === "image" && typeof v === "string") out.push(v);
    if (f.type === "images" && Array.isArray(v)) out.push(...(v as string[]));
    if (f.type === "array" && Array.isArray(v)) for (const it of v) out.push(...collectImages(f.fields ?? [], it as Record<string, unknown>));
  }
  return out.filter((u) => u.startsWith("/api/uploads/"));
}

/** Whether any known document still references an upload URL. */
export async function isUploadReferenced(url: string) {
  const checks = [
    catalog.Product.exists({ $or: [{ images: url }, { "variants.image": url }] }),
    catalog.Category.exists({ image: url }), catalog.Brand.exists({ logo: url }), catalog.Review.exists({ image: url }),
    content.HeroSlide.exists({ $or: [{ imageDesktop: url }, { imageMobile: url }] }), content.PromotionalBanner.exists({ image: url }),
    content.BlogPost.exists({ cover: url }), content.Testimonial.exists({ image: url }), content.TeamMember.exists({ photo: url }),
    content.PageContent.exists({ image: url }), content.SiteSettings.exists({ $or: [{ logo: url }, { favicon: url }, { "payments.qr.qrImage": url }, { "seo.ogImage": url }] }),
  ];
  return (await Promise.all(checks)).some(Boolean);
}

/** Delete uploads that were removed from a document and are no longer referenced anywhere. */
export async function cleanupRemovedImages(before: string[], after: string[]) {
  const removed = before.filter((u) => !after.includes(u));
  for (const u of new Set(removed)) await deleteUploadByUrl(u, isUploadReferenced);
}

export function invalidate(tags: string[]) {
  for (const t of tags) revalidateTag(t, { expire: 0 });
}
