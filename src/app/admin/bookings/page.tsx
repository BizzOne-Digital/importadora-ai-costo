import { connectDB } from "@/lib/db";
import { Booking } from "@/models/content";
import { getAvailability } from "@/services/booking";
import { OpButton } from "@/components/admin/OpButton";
import { StatusPill } from "@/components/admin/StatusPill";
import { AvailabilityForm } from "@/components/admin/AvailabilityForm";

const fmt = (d: Date) => d.toLocaleString("es-EC", { timeZone: "America/Guayaquil", weekday: "short", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

export default async function BookingsAdmin({ searchParams }: { searchParams: Promise<{ past?: string }> }) {
  const sp = await searchParams;
  await connectDB();
  const now = new Date();
  const [bookings, av] = await Promise.all([
    Booking.find(sp.past ? { startsAt: { $lt: now } } : { startsAt: { $gte: new Date(now.getTime() - 864e5) } }).sort({ startsAt: sp.past ? -1 : 1 }).limit(100).populate("type", "name").lean(),
    getAvailability(),
  ]);
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-extrabold">Reservas</h1>
        <a href={sp.past ? "/admin/bookings" : "/admin/bookings?past=1"} className="text-sm font-semibold text-navy underline">{sp.past ? "Ver próximas" : "Ver pasadas"}</a>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-line bg-white shadow-card">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-soft text-xs uppercase text-muted"><tr><th className="p-3">Fecha</th><th className="p-3">Tipo</th><th className="p-3">Cliente</th><th className="p-3">Estado</th><th className="p-3">Acciones</th></tr></thead>
          <tbody className="divide-y divide-line">
            {bookings.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-muted">Sin reservas.</td></tr>}
            {bookings.map((b) => (
              <tr key={String(b._id)}>
                <td className="p-3 font-semibold">{fmt(b.startsAt)}</td>
                <td className="p-3">{(b.type as { name?: { es?: string } })?.name?.es}</td>
                <td className="p-3">{b.name}<br /><span className="text-xs text-muted">{b.phone} · {b.email}</span>{b.notes && <p className="text-xs">{b.notes}</p>}</td>
                <td className="p-3"><StatusPill s={b.status} /></td>
                <td className="flex flex-wrap gap-1 p-3">
                  {b.status === "pending" && <OpButton variant="green" body={{ op: "booking.status", id: String(b._id), status: "confirmed" }}>Confirmar</OpButton>}
                  {b.status === "confirmed" && <OpButton body={{ op: "booking.status", id: String(b._id), status: "completed" }}>Completada</OpButton>}
                  {["pending", "confirmed"].includes(b.status) && <OpButton variant="red" confirmMsg="¿Cancelar reserva?" body={{ op: "booking.status", id: String(b._id), status: "cancelled" }}>Cancelar</OpButton>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <AvailabilityForm initial={JSON.parse(JSON.stringify({ weekdays: av.weekdays, open: av.open, close: av.close, blockedDates: av.blockedDates, capacityPerSlot: av.capacityPerSlot }))} />
    </div>
  );
}
