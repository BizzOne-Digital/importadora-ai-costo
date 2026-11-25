import { z } from "zod";
import { ok, parseJson, rateLimit, route } from "@/lib/api";
import { cartLineSchema } from "@/lib/validation";
import { quote } from "@/services/pricing";

export const runtime = "nodejs";

/** Server-priced cart summary for the cart and checkout pages. */
export const POST = route({}, async (req, _c, user) => {
  await rateLimit("quote", 120, 60);
  const b = await parseJson(
    req,
    z.object({
      items: z.array(cartLineSchema).max(100),
      email: z.union([z.literal(""), z.string().email()]).optional(),
      couponCode: z.string().max(40).optional(),
      shippingRuleId: z.union([z.literal(""), z.string().regex(/^[a-f0-9]{24}$/i)]).optional(),
      province: z.string().max(60).optional(),
      city: z.string().max(80).optional(),
      locale: z.enum(["es", "en"]).default("es"),
    }),
  );
  const q = await quote({
    lines: b.items.filter((i) => !i.savedForLater),
    locale: b.locale,
    email: b.email || user?.email,
    userId: user?.id ?? null,
    couponCode: b.couponCode,
    shippingRuleId: b.shippingRuleId || undefined,
    province: b.province,
    city: b.city,
  });
  const saved = b.items.filter((i) => i.savedForLater);
  const savedQuote = saved.length ? await quote({ lines: saved, locale: b.locale }) : null;
  return ok({
    quote: { ...q, discounts: q.discounts.map((d) => ({ code: d.code, label: d.label, amountCents: d.amountCents })) },
    saved: savedQuote?.lines ?? [],
  });
});
