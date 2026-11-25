import { ok, parseJson, rateLimit, route } from "@/lib/api";
import { contactSchema } from "@/lib/validation";
import { ContactMessage } from "@/models/content";
import { notifyAdmin } from "@/lib/email";

export const runtime = "nodejs";

export const POST = route({}, async (req) => {
  await rateLimit("contact", 5, 600);
  const b = await parseJson(req, contactSchema);
  const msg = await ContactMessage.create(b);
  await notifyAdmin("Nuevo mensaje de contacto", `${b.name} (${b.email}) — ${b.subject}\n\n${b.message}`, `/admin/messages?id=${msg._id}`);
  return ok();
});
