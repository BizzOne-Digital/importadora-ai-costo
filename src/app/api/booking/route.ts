import { NextResponse } from "next/server";
import { HttpError, ok, parseJson, rateLimit, route } from "@/lib/api";
import { bookingSchema } from "@/lib/validation";
import { connectDB } from "@/lib/db";
import { Booking, BookingType } from "@/models/content";
import { getAvailability, getSlots, toUtc } from "@/services/booking";
import { notifyAdmin, sendMail, templates } from "@/lib/email";
import { getLocale } from "@/lib/i18n";

export const runtime = "nodejs";

/** GET ?date=YYYY-MM-DD&type=<id> → available times. */
export async function GET(req: Request) {
  const u = new URL(req.url);
  const date = u.searchParams.get("date") ?? "";
  const type = u.searchParams.get("type") ?? "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^[a-f0-9]{24}$/i.test(type)) return NextResponse.json({ slots: [] });
  await connectDB();
  return NextResponse.json({ slots: await getSlots(date, type) }, { headers: { "Cache-Control": "no-store" } });
}

export const POST = route({}, async (req, _c, user) => {
  await rateLimit("booking", 5, 3600);
  const b = await parseJson(req, bookingSchema);
  const locale = await getLocale();
  const type = await BookingType.findOne({ _id: b.typeId, active: true }).lean();
  if (!type) throw new HttpError(404, "Booking type not found");
  const slots = await getSlots(b.date, b.typeId);
  if (!slots.includes(b.time)) throw new HttpError(409, locale === "es" ? "Ese horario ya no está disponible" : "That time is no longer available");
  const av = await getAvailability();
  const startsAt = toUtc(b.date, b.time);
  const endsAt = new Date(startsAt.getTime() + (type.durationMin || 30) * 60e3);
  // Unique slotKey per capacity index prevents double booking under concurrency.
  let created = null;
  for (let i = 0; i < (av.capacityPerSlot || 1) && !created; i++) {
    try {
      created = await Booking.create({
        type: type._id, user: user?.id ?? null, name: b.name, email: b.email, phone: b.phone, whatsapp: b.whatsapp,
        startsAt, endsAt, slotKey: `${startsAt.toISOString()}#${i}`, notes: b.notes, status: type.requiresApproval ? "pending" : "confirmed",
      });
    } catch (e) {
      if ((e as { code?: number }).code !== 11000) throw e;
    }
  }
  if (!created) throw new HttpError(409, locale === "es" ? "Ese horario ya no está disponible" : "That time is no longer available");
  const when = `${b.date} ${b.time}`;
  const t = templates.booking(locale, when, created.status === "pending" ? (locale === "es" ? "pendiente de confirmación" : "pending confirmation") : (locale === "es" ? "confirmada" : "confirmed"));
  void sendMail(b.email, t.s, t.lines);
  void notifyAdmin("Nueva reserva", `${b.name} — ${when} — ${b.phone}`, "/admin/bookings");
  return ok({ status: created.status });
});
