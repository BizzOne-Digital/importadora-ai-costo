import "server-only";
import { Booking, BookingAvailability, BookingType } from "@/models/content";

/** America/Guayaquil is UTC-5 year-round (no DST). */
const OFFSET = "-05:00";
export const toUtc = (date: string, time: string) => new Date(`${date}T${time}:00${OFFSET}`);
const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const hhmm = (n: number) => `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;

export async function getAvailability() {
  return (await BookingAvailability.findOne({ key: "main" }).lean()) ?? { weekdays: [1, 2, 3, 4, 5, 6], open: "09:00", close: "18:00", blockedDates: [] as string[], capacityPerSlot: 1 };
}

/** Free slots for a date and booking type (respects hours, blocked dates, capacity, past times). */
export async function getSlots(date: string, typeId: string) {
  const [av, type] = await Promise.all([getAvailability(), BookingType.findOne({ _id: typeId, active: true }).lean()]);
  if (!type) return [];
  const weekday = new Date(`${date}T12:00:00${OFFSET}`).getUTCDay();
  if (!av.weekdays.includes(weekday) || av.blockedDates.includes(date)) return [];
  const dur = type.durationMin || 30;
  const dayStart = toUtc(date, "00:00");
  const dayEnd = new Date(dayStart.getTime() + 864e5);
  const taken = await Booking.find({ startsAt: { $gte: dayStart, $lt: dayEnd }, status: { $in: ["pending", "confirmed"] } }).select("startsAt endsAt").lean();
  const now = Date.now() + 60 * 60e3; // at least 1h notice
  const slots: string[] = [];
  for (let t = mins(av.open); t + dur <= mins(av.close); t += dur) {
    const s = toUtc(date, hhmm(t));
    const e = new Date(s.getTime() + dur * 60e3);
    if (s.getTime() < now) continue;
    const overlapping = taken.filter((b) => b.startsAt < e && b.endsAt > s).length;
    if (overlapping < (av.capacityPerSlot || 1)) slots.push(hhmm(t));
  }
  return slots;
}
