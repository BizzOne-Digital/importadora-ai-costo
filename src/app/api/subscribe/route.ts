import { ok, parseJson, rateLimit, route } from "@/lib/api";
import { subscribeSchema } from "@/lib/validation";
import { Subscriber } from "@/models/content";

export const runtime = "nodejs";

/** Stores marketing consent. Welcome discounts are linked to this email and enforced at checkout. */
export const POST = route({}, async (req) => {
  await rateLimit("subscribe", 5, 600);
  const b = await parseJson(req, subscribeSchema);
  await Subscriber.findOneAndUpdate(
    { email: b.email },
    {
      $set: { consent: true, consentAt: new Date(), active: true, locale: b.locale, ...(b.whatsapp ? { whatsapp: b.whatsapp } : {}) },
      $setOnInsert: { source: b.source },
    },
    { upsert: true },
  );
  return ok();
});
