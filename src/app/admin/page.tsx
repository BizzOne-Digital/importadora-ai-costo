import Link from "next/link";
import { AlertTriangle, DollarSign, ShoppingBag, Users, Crown, CalendarDays, Mail, Package } from "lucide-react";
import { connectDB } from "@/lib/db";
import { formatMoney } from "@/lib/format";
import { Order, Membership, Payment } from "@/models/commerce";
import { Product } from "@/models/catalog";
import { User } from "@/models/users";
import { Booking, Subscriber } from "@/models/content";

const RANGES = { "7": 7, "30": 30, "90": 90, "365": 365 } as const;

export default async function AdminDashboard({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const sp = await searchParams;
  const days = RANGES[(sp.days ?? "30") as keyof typeof RANGES] ?? 30;
  // eslint-disable-next-line react-hooks/purity -- server component evaluated per request
  const since = new Date(Date.now() - days * 864e5);
  await connectDB();
  const [revenue, byStatus, products, lowStock, customers, vip, bookings, subscribers, popular, txs, awaiting, daily] = await Promise.all([
    Order.aggregate([{ $match: { paymentStatus: "paid", createdAt: { $gte: since } } }, { $group: { _id: null, total: { $sum: "$totalCents" }, n: { $sum: 1 } } }]),
    Order.aggregate([{ $match: { createdAt: { $gte: since } } }, { $group: { _id: "$paymentStatus", n: { $sum: 1 } } }]),
    Product.countDocuments({ status: "published" }),
    Product.find({ status: "published", variants: { $size: 0 }, $expr: { $lte: ["$stock", "$lowStockThreshold"] } }).select("name sku stock slug").limit(10).lean(),
    User.countDocuments({ role: "customer" }),
    Membership.countDocuments({ status: "active", expiresAt: { $gt: new Date() } }),
    Booking.countDocuments({ status: { $in: ["pending", "confirmed"] }, startsAt: { $gte: new Date() } }),
    Subscriber.countDocuments({ active: true }),
    Order.aggregate([{ $match: { paymentStatus: "paid", createdAt: { $gte: since } } }, { $unwind: "$items" }, { $group: { _id: "$items.name", qty: { $sum: "$items.qty" }, cents: { $sum: "$items.lineCents" } } }, { $sort: { qty: -1 } }, { $limit: 8 }]),
    Payment.find({ order: { $ne: null } }).sort({ createdAt: -1 }).limit(8).populate("order", "reference").select("method status amountCents createdAt order").lean(),
    Order.countDocuments({ paymentStatus: "awaiting_verification" }),
    Order.aggregate([
      { $match: { paymentStatus: "paid", createdAt: { $gte: since } } },
      { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "America/Guayaquil" } }, cents: { $sum: "$totalCents" } } },
      { $sort: { _id: 1 } },
    ]),
  ]);
  const rev = revenue[0] ?? { total: 0, n: 0 };
  const max = Math.max(1, ...daily.map((d) => d.cents));
  const cards = [
    { label: "Ingresos pagados", value: formatMoney(rev.total), Icon: DollarSign },
    { label: "Pedidos pagados", value: rev.n, Icon: ShoppingBag },
    { label: "Productos publicados", value: products, Icon: Package },
    { label: "Clientes", value: customers, Icon: Users },
    { label: "Miembros VIP activos", value: vip, Icon: Crown },
    { label: "Reservas próximas", value: bookings, Icon: CalendarDays },
    { label: "Suscriptores", value: subscribers, Icon: Mail },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-extrabold">Resumen</h1>
        <nav className="flex gap-1 rounded-lg bg-white p-1 shadow-card" aria-label="Rango">
          {Object.keys(RANGES).map((d) => (
            <Link key={d} href={`/admin?days=${d}`} className={`rounded-md px-3 py-1.5 text-sm font-semibold ${String(days) === d ? "bg-navy text-white" : "hover:bg-soft"}`}>{d} días</Link>
          ))}
        </nav>
      </div>

      {awaiting > 0 && (
        <Link href="/admin/orders?payment=awaiting_verification" className="flex items-center gap-3 rounded-xl border border-gold bg-cream p-4 font-semibold text-navy">
          <AlertTriangle className="size-5 text-promo" aria-hidden />{awaiting} pago(s) por transferencia/QR esperando verificación
        </Link>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
        {cards.map(({ label, value, Icon }) => (
          <div key={label} className="rounded-2xl border border-line bg-white p-4 shadow-card">
            <Icon className="size-5 text-gold" aria-hidden />
            <p className="mt-2 font-display text-2xl font-extrabold text-navy">{value}</p>
            <p className="text-xs text-muted">{label}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <section className="rounded-2xl border border-line bg-white p-5 shadow-card xl:col-span-2">
          <h2 className="font-bold">Ingresos diarios</h2>
          {daily.length === 0 ? <p className="mt-6 text-sm text-muted">Sin ventas pagadas en este periodo.</p> : (
            <div className="mt-4 flex h-48 items-end gap-1" role="img" aria-label="Gráfico de ingresos diarios">
              {daily.map((d) => (
                <div key={d._id} className="group relative flex-1">
                  <div className="rounded-t bg-navy transition group-hover:bg-gold" style={{ height: `${(d.cents / max) * 176}px` }} />
                  <span className="pointer-events-none absolute -top-8 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded bg-ink px-2 py-1 text-xs text-white group-hover:block">{d._id}: {formatMoney(d.cents)}</span>
                </div>
              ))}
            </div>
          )}
        </section>
        <section className="rounded-2xl border border-line bg-white p-5 shadow-card">
          <h2 className="font-bold">Pedidos por estado de pago</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {byStatus.length === 0 && <li className="text-muted">Sin pedidos.</li>}
            {byStatus.map((s) => (
              <li key={s._id} className="flex justify-between"><Link href={`/admin/orders?payment=${s._id}`} className="hover:underline">{s._id}</Link><strong>{s.n}</strong></li>
            ))}
          </ul>
        </section>
        <section className="rounded-2xl border border-line bg-white p-5 shadow-card">
          <h2 className="font-bold">Productos más vendidos</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {popular.length === 0 && <li className="text-muted">Sin datos.</li>}
            {popular.map((p) => <li key={p._id} className="flex justify-between gap-2"><span className="truncate">{p._id}</span><strong>{p.qty}</strong></li>)}
          </ul>
        </section>
        <section className="rounded-2xl border border-line bg-white p-5 shadow-card">
          <h2 className="flex items-center gap-2 font-bold"><AlertTriangle className="size-4 text-promo" aria-hidden />Stock bajo</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {lowStock.length === 0 && <li className="text-muted">Todo en orden.</li>}
            {lowStock.map((p) => <li key={String(p._id)} className="flex justify-between gap-2"><Link href={`/admin/inventory?q=${p.sku}`} className="truncate hover:underline">{p.name?.es}</Link><strong className="text-promo">{p.stock}</strong></li>)}
          </ul>
        </section>
        <section className="rounded-2xl border border-line bg-white p-5 shadow-card">
          <h2 className="font-bold">Transacciones recientes</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {txs.length === 0 && <li className="text-muted">Sin transacciones.</li>}
            {txs.map((t) => (
              <li key={String(t._id)} className="flex justify-between gap-2">
                <span className="truncate">{(t.order as { reference?: string })?.reference} · {t.method}</span>
                <span>{t.status} · <strong>{formatMoney(t.amountCents)}</strong></span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
