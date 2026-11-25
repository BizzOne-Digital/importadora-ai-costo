import { z } from "zod";
import { HttpError, ok, parseJson, rateLimit, route } from "@/lib/api";
import { createSession, destroySession, hashPassword, verifyPassword, randomToken, sha256 } from "@/lib/auth";
import { loginSchema, registerSchema } from "@/lib/validation";
import { User, AuthToken, Session } from "@/models/users";
import { Subscriber } from "@/models/content";
import { sendMail, templates } from "@/lib/email";
import { getLocale } from "@/lib/i18n";

export const runtime = "nodejs";

// Constant-time-ish failure path: always run bcrypt to avoid user enumeration by timing.
let dummyHash: Promise<string> | null = null;
const getDummyHash = () => (dummyHash ??= hashPassword(randomToken()));

export const POST = route<{ params: Promise<{ action: string }> }>({}, async (req, ctx) => {
  const { action } = await ctx.params;
  const locale = await getLocale();

  if (action === "register") {
    await rateLimit("register", 5, 3600);
    const b = await parseJson(req, registerSchema);
    if (await User.exists({ email: b.email })) throw new HttpError(409, locale === "es" ? "Ya existe una cuenta con este correo" : "An account with this email already exists");
    const u = await User.create({ email: b.email, name: b.name, phone: b.phone, passwordHash: await hashPassword(b.password), marketingConsent: b.marketingConsent, locale });
    if (b.marketingConsent) await Subscriber.updateOne({ email: b.email }, { $set: { consent: true, consentAt: new Date(), active: true }, $setOnInsert: { source: "newsletter" } }, { upsert: true });
    await createSession(String(u._id));
    const t = templates.welcome(locale, b.name);
    void sendMail(b.email, t.s, t.lines);
    return ok();
  }

  if (action === "login") {
    const b = await parseJson(req, loginSchema);
    await rateLimit("login", 10, 900, `${b.email}`);
    await rateLimit("login-ip", 30, 900);
    const u = await User.findOne({ email: b.email }).select("+passwordHash status role").lean();
    const valid = await verifyPassword(b.password, u?.passwordHash ?? (await getDummyHash()));
    if (!u || !valid || u.status !== "active") throw new HttpError(401, locale === "es" ? "Correo o contraseña incorrectos" : "Incorrect email or password");
    await createSession(String(u._id));
    return ok({ role: u.role });
  }

  if (action === "logout") {
    await destroySession();
    return ok();
  }

  if (action === "forgot") {
    await rateLimit("forgot", 5, 3600);
    const { email } = await parseJson(req, z.object({ email: z.string().trim().toLowerCase().email() }));
    const u = await User.findOne({ email }).select("_id locale").lean();
    if (u) {
      const token = randomToken();
      await AuthToken.create({ tokenHash: sha256(token), user: u._id, purpose: "reset", expiresAt: new Date(Date.now() + 3600e3) });
      const t = templates.reset((u.locale as "es" | "en") ?? locale);
      void sendMail(email, t.s, t.lines, { label: t.cta, href: `/forgot-password?token=${token}` });
    }
    return ok(); // same response either way
  }

  if (action === "reset") {
    await rateLimit("reset", 10, 3600);
    const b = await parseJson(req, z.object({ token: z.string().min(20).max(100), password: z.string().min(8).max(128) }));
    const t = await AuthToken.findOneAndDelete({ tokenHash: sha256(b.token), purpose: "reset", expiresAt: { $gt: new Date() } });
    if (!t) throw new HttpError(400, locale === "es" ? "El enlace no es válido o expiró" : "Link is invalid or expired");
    await User.updateOne({ _id: t.user }, { passwordHash: await hashPassword(b.password) });
    await Session.deleteMany({ user: t.user }); // sign out everywhere
    return ok();
  }

  throw new HttpError(404, "Not found");
});
