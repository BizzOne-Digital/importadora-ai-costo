import { ok, route } from "@/lib/api";
import { getResource } from "@/lib/admin";

export const runtime = "nodejs";
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Lightweight {value,label} options for ref pickers (searchable, capped). */
export const GET = route<{ params: Promise<{ resource: string }> }>({ auth: "staff" }, async (req, ctx) => {
  const { res, model } = getResource((await ctx.params).resource);
  const u = new URL(req.url);
  const q = (u.searchParams.get("q") ?? "").trim().slice(0, 60);
  const ids = (u.searchParams.get("ids") ?? "").split(",").filter((x) => /^[a-f0-9]{24}$/i.test(x));
  const filter: Record<string, unknown> = {};
  if (u.searchParams.get("filter") === "root") filter.parent = null;
  if (ids.length) filter._id = { $in: ids };
  else if (q) filter[res.titleField] = new RegExp(esc(q), "i");
  const docs = await model.find(filter).sort(res.sort ?? { createdAt: -1 }).limit(ids.length ? 200 : 50).select(`${res.titleField} sku`).lean();
  const label = (d: Record<string, unknown>) => res.titleField.split(".").reduce<unknown>((o, k) => (o as Record<string, unknown>)?.[k], d) as string;
  return ok({ options: docs.map((d) => ({ value: String(d._id), label: `${label(d as Record<string, unknown>) ?? ""}${(d as { sku?: string }).sku ? ` (${(d as { sku?: string }).sku})` : ""}` })) });
});
