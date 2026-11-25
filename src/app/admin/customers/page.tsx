import { connectDB } from "@/lib/db";
import { formatMoney } from "@/lib/format";
import { User } from "@/models/users";
import { Order, Membership, CouponRedemption } from "@/models/commerce";
import { OpButton } from "@/components/admin/OpButton";
import { StatusPill } from "@/components/admin/StatusPill";

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export default async function CustomersAdmin({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  await connectDB();
  const filter: Record<string, unknown> = { role: "customer" };
  if (sp.q) { const rx = new RegExp(esc(sp.q.slice(0, 60)), "i"); filter.$or = [{ name: rx }, { email: rx }, { phone: rx }]; }
  const [users, total] = await Promise.all([User.find(filter).sort({ createdAt: -1 }).skip((page - 1) * 30).limit(30).select("name email phone status createdAt").lean(), User.countDocuments(filter)]);
  const ids = users.map((u) => u._id);
  const emails = users.map((u) => u.email);
  const [stats, mems, reds] = await Promise.all([
    Order.aggregate([{ $match: { user: { $in: ids } } }, { $group: { _id: "$user", n: { $sum: 1 }, paid: { $sum: { $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$totalCents", 0] } } } }]),
    Membership.find({ user: { $in: ids }, status: "active" }).select("user").lean(),
    CouponRedemption.find({ email: { $in: emails }, status: { $ne: "released" } }).select("email kind").lean(),
  ]);
  const byUser = new Map(stats.map((s) => [String(s._id), s]));
  const vip = new Set(mems.map((x) => String(x.user)));
  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-extrabold">Clientes ({total})</h1>
      <form className="flex gap-2 rounded-2xl bg-white p-3 shadow-card"><input name="q" defaultValue={sp.q} placeholder="Nombre, correo o teléfono" className="h-10 flex-1 rounded-lg border border-line px-3 text-sm" /><button className="h-10 rounded-lg bg-navy px-4 text-sm font-bold text-white">Buscar</button></form>
      <div className="overflow-x-auto rounded-2xl border border-line bg-white shadow-card">
        <table className="w-full min-w-[800px] text-left text-sm">
          <thead className="bg-soft text-xs uppercase text-muted"><tr><th className="p-3">Cliente</th><th className="p-3">Pedidos</th><th className="p-3">Total pagado</th><th className="p-3">VIP</th><th className="p-3">Descuentos usados</th><th className="p-3">Estado</th><th className="p-3" /></tr></thead>
          <tbody className="divide-y divide-line">
            {users.length === 0 && <tr><td colSpan={7} className="p-8 text-center text-muted">Sin clientes.</td></tr>}
            {users.map((u) => {
              const s = byUser.get(String(u._id));
              const id = String(u._id);
              return (
                <tr key={id}>
                  <td className="p-3">{u.name}<br /><span className="text-xs text-muted">{u.email} {u.phone && `· ${u.phone}`}</span></td>
                  <td className="p-3">{s?.n ?? 0}</td>
                  <td className="p-3">{formatMoney(s?.paid ?? 0)}</td>
                  <td className="p-3">{vip.has(id) ? "Sí" : "—"}</td>
                  <td className="p-3 text-xs">{reds.filter((r) => r.email === u.email).map((r) => r.kind).join(", ") || "—"}</td>
                  <td className="p-3"><StatusPill s={u.status === "active" ? "active" : "cancelled"} /></td>
                  <td className="p-3">
                    {u.status === "active"
                      ? <OpButton variant="red" confirmMsg="¿Suspender cuenta? Se cerrarán sus sesiones." body={{ op: "customer.status", id, status: "suspended" }}>Suspender</OpButton>
                      : <OpButton variant="green" body={{ op: "customer.status", id, status: "active" }}>Reactivar</OpButton>}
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
