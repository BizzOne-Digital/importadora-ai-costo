import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { siteUrl } from "@/config/site";

let transporter: Transporter | null = null;
export const isSmtpConfigured = () => Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

function tx() {
  if (!isSmtpConfigured()) return null;
  transporter ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  return transporter;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Branded HTML wrapper. Body lines are escaped; `cta` adds a yellow button. */
function layout(title: string, lines: string[], cta?: { label: string; href: string }) {
  return `<!doctype html><html><body style="margin:0;background:#F5F7FB;font-family:Arial,sans-serif;color:#101828">
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px">
<table width="560" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:12px;overflow:hidden">
<tr><td style="background:#051C43;padding:20px 24px;color:#FFC800;font-weight:800;font-size:20px">IMPORTADORA AL COSTO</td></tr>
<tr><td style="padding:24px"><h1 style="font-size:20px;margin:0 0 12px;color:#051C43">${esc(title)}</h1>
${lines.map((l) => `<p style="margin:0 0 10px;line-height:1.6">${esc(l)}</p>`).join("")}
${cta ? `<p style="margin:20px 0 0"><a href="${cta.href.startsWith("http") ? cta.href : siteUrl() + cta.href}" style="background:#FFC800;color:#051C43;padding:12px 20px;border-radius:8px;font-weight:700;text-decoration:none">${esc(cta.label)}</a></p>` : ""}
</td></tr>
<tr><td style="padding:16px 24px;background:#FFF8EC;font-size:12px;color:#667085">Calidad, Variedad y los Mejores Precios · Ambato, Ecuador</td></tr>
</table></td></tr></table></body></html>`;
}

/** Sends an email when SMTP is configured; otherwise logs that it was skipped (never logs the body). */
export async function sendMail(to: string, subject: string, lines: string[], cta?: { label: string; href: string }) {
  const t = tx();
  if (!t) {
    console.info(`[email] SMTP not configured — skipped "${subject}"`);
    return false;
  }
  try {
    await t.sendMail({
      from: `"${process.env.SMTP_FROM_NAME || "Importadora Al Costo"}" <${process.env.SMTP_FROM_EMAIL || process.env.SMTP_USER}>`,
      to,
      subject,
      html: layout(subject, lines, cta),
      text: lines.join("\n\n") + (cta ? `\n\n${cta.label}: ${cta.href.startsWith("http") ? cta.href : siteUrl() + cta.href}` : ""),
    });
    return true;
  } catch (e) {
    console.error("[email] send failed:", (e as Error).message);
    return false;
  }
}

export async function notifyAdmin(subject: string, body: string, adminPath?: string) {
  const to = process.env.ADMIN_EMAIL;
  if (!to) return false;
  return sendMail(to, `[Admin] ${subject}`, body.split("\n").filter(Boolean), adminPath ? { label: "Abrir en el panel", href: adminPath } : undefined);
}

/** Bilingual transactional templates. */
export const templates = {
  welcome: (l: "es" | "en", name: string) =>
    l === "es"
      ? { s: "¡Bienvenido a Importadora Al Costo!", lines: [`Hola ${name},`, "Tu cuenta fue creada correctamente. Ya puedes guardar favoritos, rastrear pedidos y usar tus descuentos."] }
      : { s: "Welcome to Importadora Al Costo!", lines: [`Hi ${name},`, "Your account was created. You can now save favorites, track orders and use your discounts."] },
  reset: (l: "es" | "en") =>
    l === "es"
      ? { s: "Restablece tu contraseña", lines: ["Recibimos una solicitud para restablecer tu contraseña. El enlace vence en 1 hora.", "Si no fuiste tú, ignora este correo."], cta: "Restablecer contraseña" }
      : { s: "Reset your password", lines: ["We received a request to reset your password. The link expires in 1 hour.", "If this wasn't you, ignore this email."], cta: "Reset password" },
  orderPlaced: (l: "es" | "en", ref: string, total: string) =>
    l === "es"
      ? { s: `Pedido recibido ${ref}`, lines: [`Recibimos tu pedido ${ref} por ${total}.`, "Te notificaremos cuando confirmemos el pago y cuando sea enviado."], cta: "Ver estado del pedido" }
      : { s: `Order received ${ref}`, lines: [`We received your order ${ref} for ${total}.`, "We will notify you when payment is confirmed and when it ships."], cta: "View order status" },
  orderStatus: (l: "es" | "en", ref: string, status: string) =>
    l === "es"
      ? { s: `Actualización de tu pedido ${ref}`, lines: [`El estado de tu pedido ${ref} ahora es: ${status}.`], cta: "Ver pedido" }
      : { s: `Update on your order ${ref}`, lines: [`Your order ${ref} status is now: ${status}.`], cta: "View order" },
  booking: (l: "es" | "en", when: string, status: string) =>
    l === "es"
      ? { s: "Tu reserva en Importadora Al Costo", lines: [`Reserva para ${when}.`, `Estado: ${status}.`] }
      : { s: "Your booking at Importadora Al Costo", lines: [`Booking for ${when}.`, `Status: ${status}.`] },
  membership: (l: "es" | "en", status: string, until?: string) =>
    l === "es"
      ? { s: "Tu Membresía VIP al Costo", lines: [`Estado de tu membresía: ${status}.`, ...(until ? [`Vigente hasta: ${until}.`] : [])] }
      : { s: "Your VIP Membership", lines: [`Membership status: ${status}.`, ...(until ? [`Valid until: ${until}.`] : [])] },
};
