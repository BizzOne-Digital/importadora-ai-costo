import { HttpError, ok, route, audit } from "@/lib/api";
import { buildDoc, getResource, invalidate } from "@/lib/admin";

export const runtime = "nodejs";
type Ctx = { params: Promise<{ resource: string }> };
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Paginated list with optional text search. */
export const GET = route<Ctx>({ auth: "staff" }, async (req, ctx) => {
  const { res, model } = getResource((await ctx.params).resource);
  const u = new URL(req.url);
  const page = Math.max(1, Number(u.searchParams.get("page")) || 1);
  const limit = Math.min(100, Number(u.searchParams.get("limit")) || 25);
  const q = (u.searchParams.get("q") ?? "").trim().slice(0, 60);
  const status = u.searchParams.get("status");
  const filter: Record<string, unknown> = {};
  if (q && res.search?.length) filter.$or = res.search.map((f) => ({ [f]: new RegExp(esc(q), "i") }));
  if (status && /^[a-z_]+$/.test(status)) filter.status = status;
  const [items, total] = await Promise.all([
    model.find(filter).sort(res.sort ?? { createdAt: -1 }).skip((page - 1) * limit).limit(limit).select("-data").lean(),
    model.countDocuments(filter),
  ]);
  return ok({ items, total, page, pages: Math.ceil(total / limit) });
});

export const POST = route<Ctx>({ auth: "staff" }, async (req, ctx, user) => {
  const { res, model } = getResource((await ctx.params).resource);
  if (res.adminOnly && user?.role !== "admin") throw new HttpError(403, "Forbidden");
  const body = await req.json().catch(() => { throw new HttpError(400, "Invalid JSON"); });
  const doc = buildDoc(res.fields, body);
  if (res.model === "Product" && doc.status === "published") doc.publishedAt = new Date();
  if (res.model === "BlogPost" && doc.status === "published" && !doc.publishedAt) doc.publishedAt = new Date();
  if (res.model === "Coupon") delete doc.usedCount;
  const created = await model.create(doc);
  invalidate(res.tags);
  await audit(user, "create", res.model, String(created._id));
  return ok({ item: created.toObject() });
});
