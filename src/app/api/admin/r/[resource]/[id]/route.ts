import { HttpError, ok, route, audit } from "@/lib/api";
import { buildDoc, cleanupRemovedImages, collectImages, getResource, invalidate } from "@/lib/admin";

export const runtime = "nodejs";
type Ctx = { params: Promise<{ resource: string; id: string }> };
const OID = /^[a-f0-9]{24}$/i;

async function load(ctx: Ctx) {
  const { resource, id } = await ctx.params;
  if (!OID.test(id)) throw new HttpError(404, "Not found");
  return { ...getResource(resource), id };
}

export const GET = route<Ctx>({ auth: "staff" }, async (_req, ctx) => {
  const { model, id } = await load(ctx);
  const item = await model.findById(id).lean();
  if (!item) throw new HttpError(404, "Not found");
  return ok({ item });
});

export const PATCH = route<Ctx>({ auth: "staff" }, async (req, ctx, user) => {
  const { res, model, id } = await load(ctx);
  if (res.adminOnly && user?.role !== "admin") throw new HttpError(403, "Forbidden");
  const before = (await model.findById(id).lean()) as Record<string, unknown> | null;
  if (!before) throw new HttpError(404, "Not found");
  const body = await req.json().catch(() => { throw new HttpError(400, "Invalid JSON"); });
  const doc = buildDoc(res.fields, body);
  if (res.model === "Product" && doc.status === "published" && !before.publishedAt) doc.publishedAt = new Date();
  if (res.model === "BlogPost" && doc.status === "published" && !doc.publishedAt) doc.publishedAt = before.publishedAt ?? new Date();
  if (res.model === "Coupon") delete doc.usedCount; // counter is maintained atomically by checkout
  if (res.model === "Product") {
    // stock changes go through the inventory adjustment workflow to keep history
    delete doc.stock;
    if (Array.isArray(doc.variants)) {
      const prev = new Map(((before.variants as { sku: string; stock: number }[]) ?? []).map((v) => [v.sku, v.stock]));
      for (const v of doc.variants as { sku: string; stock: number }[]) if (prev.has(v.sku)) v.stock = prev.get(v.sku)!;
    }
  }
  const updated = await model.findByIdAndUpdate(id, doc, { returnDocument: "after", runValidators: true }).lean();
  await cleanupRemovedImages(collectImages(res.fields, before), collectImages(res.fields, updated as Record<string, unknown>));
  invalidate(res.tags);
  await audit(user, "update", res.model, id);
  return ok({ item: updated });
});

export const DELETE = route<Ctx>({ auth: "staff" }, async (_req, ctx, user) => {
  const { res, model, id } = await load(ctx);
  if (user?.role !== "admin" && ["Product", "Category", "Brand", "Coupon", "MembershipPlan"].includes(res.model)) throw new HttpError(403, "Only admins can delete this");
  const before = (await model.findById(id).lean()) as Record<string, unknown> | null;
  if (!before) throw new HttpError(404, "Not found");
  if (res.model === "Product") {
    const { Order } = await import("@/models/commerce");
    if (await Order.exists({ "items.product": id })) throw new HttpError(409, "El producto tiene pedidos: archívalo en lugar de eliminarlo");
  }
  if (res.model === "Category") {
    const { Product } = await import("@/models/catalog");
    const { Category } = await import("@/models/catalog");
    if ((await Product.exists({ $or: [{ category: id }, { subcategory: id }] })) || (await Category.exists({ parent: id }))) throw new HttpError(409, "La categoría tiene productos o subcategorías");
  }
  await model.deleteOne({ _id: id });
  await cleanupRemovedImages(collectImages(res.fields, before), []);
  invalidate(res.tags);
  await audit(user, "delete", res.model, id);
  return ok();
});
