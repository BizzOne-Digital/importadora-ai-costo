import Link from "next/link";
import { connectDB } from "@/lib/db";
import { formatMoney } from "@/lib/format";
import { Membership, MembershipPlan } from "@/models/commerce";
import { OpButton } from "@/components/admin/OpButton";
import { StatusPill } from "@/components/admin/StatusPill";

export default async function MembershipAdmin() {
  await connectDB();
  const [plan, members] = await Promise.all([
    MembershipPlan.findOne({ slug: "vip" }).lean(),
    Membership.find().sort({ updatedAt: -1 }).limit(200).populate("user", "name email").lean(),
  ]);
  return (
    <div className="space-y-5">
      <h1 className="font-display text-2xl font-extrabold">Membresía VIP</h1>
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white p-5 shadow-card">
        {plan ? (
          <p>Plan: <strong>{plan.name?.es}</strong> · {formatMoney(plan.priceCents)}/mes · <StatusPill s={plan.active ? "active" : "pending"} /> {!plan.active && <span className="text-sm text-muted">(pendiente de aprobación de la propietaria — las inscripciones están deshabilitadas)</span>}</p>
        ) : <p className="text-muted">No hay plan configurado. Ejecuta el seed o crea uno.</p>}
        {plan && <Link href={`/admin/content/membership-plans/${plan._id}`} className="rounded-lg bg-navy px-4 py-2 text-sm font-bold text-white">Editar plan</Link>}
      </section>
      <p className="text-sm text-muted">Renovación manual: verifica el pago por transferencia y activa/renueva por 1 mes. Los pagos recurrentes requieren un proveedor compatible (pendiente).</p>
      <div className="overflow-x-auto rounded-2xl border border-line bg-white shadow-card">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-soft text-xs uppercase text-muted"><tr><th className="p-3">Cliente</th><th className="p-3">Estado</th><th className="p-3">Inicio</th><th className="p-3">Vence</th><th className="p-3">Acciones</th></tr></thead>
          <tbody className="divide-y divide-line">
            {members.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-muted">Sin miembros.</td></tr>}
            {members.map((mm) => {
              const u = mm.user as { name?: string; email?: string };
              const id = String(mm._id);
              return (
                <tr key={id}>
                  <td className="p-3">{u?.name}<br /><span className="text-xs text-muted">{u?.email}</span></td>
                  <td className="p-3"><StatusPill s={mm.status} />{mm.cancelledAt && mm.status === "active" && <span className="ml-1 text-xs text-promo">no renueva</span>}</td>
                  <td className="p-3">{mm.startsAt ? new Date(mm.startsAt).toLocaleDateString("es-EC") : "—"}</td>
                  <td className="p-3">{mm.expiresAt ? new Date(mm.expiresAt).toLocaleDateString("es-EC") : "—"}</td>
                  <td className="flex flex-wrap gap-1 p-3">
                    {mm.status === "pending" && <OpButton variant="green" confirmMsg="¿Pago verificado? Activar 1 mes." body={{ op: "membership.set", id, action: "activate", months: 1 }}>Activar</OpButton>}
                    {mm.status === "active" && <OpButton confirmMsg="¿Pago de renovación verificado?" body={{ op: "membership.set", id, action: "renew", months: 1 }}>Renovar +1 mes</OpButton>}
                    {["pending", "active"].includes(mm.status) && !mm.cancelledAt && <OpButton variant="red" confirmMsg="¿Cancelar renovación?" body={{ op: "membership.set", id, action: "cancel" }}>Cancelar</OpButton>}
                    {mm.status === "active" && <OpButton confirmMsg="¿Marcar como vencida ahora?" body={{ op: "membership.set", id, action: "expire" }}>Vencer</OpButton>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
