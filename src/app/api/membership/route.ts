import { z } from "zod";
import { HttpError, ok, parseJson, route } from "@/lib/api";
import { Membership, MembershipPlan, Payment } from "@/models/commerce";
import { notifyAdmin, sendMail, templates } from "@/lib/email";
import { getLocale } from "@/lib/i18n";

export const runtime = "nodejs";

/**
 * join: creates a PENDING membership with a manual bank-transfer payment (no recurring
 * provider configured). An admin activates it after verifying the payment.
 * cancel: stops renewal; benefits remain until expiresAt.
 */
export const POST = route({ auth: "user" }, async (req, _c, user) => {
  const { action, acceptTerms } = await parseJson(req, z.object({ action: z.enum(["join", "cancel"]), acceptTerms: z.boolean().optional() }));
  const locale = await getLocale();
  const plan = await MembershipPlan.findOne({ slug: "vip" }).lean();

  if (action === "join") {
    if (!plan?.active) throw new HttpError(409, "VIP membership is not available yet");
    if (acceptTerms !== true) throw new HttpError(400, locale === "es" ? "Debes aceptar los términos de la membresía" : "You must accept the membership terms");
    const current = await Membership.findOne({ user: user!.id, status: { $in: ["pending", "active"] } }).lean();
    if (current) throw new HttpError(409, locale === "es" ? "Ya tienes una membresía activa o pendiente" : "You already have an active or pending membership");
    const mem = await Membership.create({ user: user!.id, plan: plan._id, status: "pending", billing: "manual" });
    await Payment.create({ membership: mem._id, method: "bank_qr", amountCents: plan.priceCents, status: "pending" });
    void notifyAdmin("Solicitud de Membresía VIP", `${user!.name} (${user!.email}) solicitó la membresía VIP.`, "/admin/membership");
    const t = templates.membership(locale, locale === "es" ? "pendiente de pago" : "pending payment");
    void sendMail(user!.email, t.s, t.lines);
    return ok();
  }

  const mem = await Membership.findOne({ user: user!.id, status: { $in: ["pending", "active"] } });
  if (!mem) throw new HttpError(404, "No membership");
  if (mem.status === "pending") mem.status = "cancelled";
  mem.cancelledAt = new Date();
  await mem.save();
  const t = templates.membership(locale, locale === "es" ? "cancelada (sin renovación)" : "cancelled (no renewal)", mem.expiresAt?.toISOString().slice(0, 10));
  void sendMail(user!.email, t.s, t.lines);
  return ok();
});
