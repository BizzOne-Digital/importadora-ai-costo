import { z } from "zod";
import { HttpError, ok, parseJson, route } from "@/lib/api";
import { addressSchema } from "@/lib/validation";
import { hashPassword, verifyPassword } from "@/lib/auth";
import { User } from "@/models/users";
import { Subscriber } from "@/models/content";

export const runtime = "nodejs";

const profileSchema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().max(20).optional().default(""),
  whatsapp: z.string().trim().max(20).optional().default(""),
  marketingConsent: z.boolean().optional().default(false),
  locale: z.enum(["es", "en"]).optional(),
  currentPassword: z.string().max(128).optional(),
  newPassword: z.string().min(8).max(128).optional(),
});

/** Update own profile (and optionally password). */
export const PATCH = route({ auth: "user" }, async (req, _c, user) => {
  const b = await parseJson(req, profileSchema);
  const u = await User.findById(user!.id).select("+passwordHash email");
  if (!u) throw new HttpError(404, "Not found");
  if (b.newPassword) {
    if (!b.currentPassword || !(await verifyPassword(b.currentPassword, u.passwordHash))) throw new HttpError(400, "Current password is incorrect");
    u.passwordHash = await hashPassword(b.newPassword);
  }
  Object.assign(u, { name: b.name, phone: b.phone, whatsapp: b.whatsapp, marketingConsent: b.marketingConsent, ...(b.locale ? { locale: b.locale } : {}) });
  await u.save();
  await Subscriber.updateOne({ email: u.email }, b.marketingConsent ? { $set: { consent: true, consentAt: new Date(), active: true } } : { $set: { active: false } }, { upsert: b.marketingConsent });
  return ok();
});

/** Replace own address book. */
export const PUT = route({ auth: "user" }, async (req, _c, user) => {
  const { addresses } = await parseJson(req, z.object({ addresses: z.array(addressSchema).max(10) }));
  let def = false;
  const list = addresses.map((a) => {
    const isDefault = a.isDefault && !def;
    if (isDefault) def = true;
    return { ...a, isDefault };
  });
  if (list.length && !def) list[0].isDefault = true;
  await User.updateOne({ _id: user!.id }, { addresses: list });
  return ok();
});
