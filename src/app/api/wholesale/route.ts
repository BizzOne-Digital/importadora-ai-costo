import { ok, parseJson, rateLimit, route } from "@/lib/api";
import { wholesaleSchema } from "@/lib/validation";
import { WholesaleInquiry } from "@/models/content";
import { notifyAdmin } from "@/lib/email";

export const runtime = "nodejs";

export const POST = route({}, async (req) => {
  await rateLimit("wholesale", 5, 600);
  const b = await parseJson(req, wholesaleSchema);
  const doc = await WholesaleInquiry.create(b);
  await notifyAdmin("Nueva consulta mayorista", `${b.name} ${b.business ? `(${b.business})` : ""} — ${b.city}\n${b.email} / ${b.phone}\n\n${b.message}`, `/admin/inquiries?id=${doc._id}`);
  return ok();
});
