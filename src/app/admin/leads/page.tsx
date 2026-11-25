import Link from "next/link";
import { connectDB } from "@/lib/db";
import { ContactMessage, WholesaleInquiry, Subscriber } from "@/models/content";
import { OpButton } from "@/components/admin/OpButton";
import { StatusPill } from "@/components/admin/StatusPill";

const TABS = { contact: "Contacto", wholesale: "Mayoristas", subscribers: "Suscriptores" } as const;
const d = (x: Date) => new Date(x).toLocaleString("es-EC", { timeZone: "America/Guayaquil" });

export default async function LeadsAdmin({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const sp = await searchParams;
  const tab = (Object.keys(TABS).includes(sp.tab ?? "") ? sp.tab : "contact") as keyof typeof TABS;
  await connectDB();
  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-extrabold">Mensajes y leads</h1>
      <nav className="flex gap-1">{Object.entries(TABS).map(([k, v]) => <Link key={k} href={`/admin/leads?tab=${k}`} className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${k === tab ? "bg-navy text-white" : "bg-white"}`}>{v}</Link>)}</nav>
      {tab === "contact" && <Contact />}
      {tab === "wholesale" && <Wholesale />}
      {tab === "subscribers" && <Subs />}
    </div>
  );
}

async function Contact() {
  const items = await ContactMessage.find().sort({ createdAt: -1 }).limit(100).lean();
  return (
    <ul className="space-y-3">
      {items.length === 0 && <li className="rounded-2xl bg-white p-8 text-center text-muted">Sin mensajes.</li>}
      {items.map((x) => (
        <li key={String(x._id)} className="rounded-2xl border border-line bg-white p-4 shadow-card">
          <div className="flex flex-wrap justify-between gap-2"><p className="font-semibold">{x.name} · <a href={`mailto:${x.email}`} className="text-navy underline">{x.email}</a> {x.phone && `· ${x.phone}`}</p><span className="flex items-center gap-2 text-xs text-muted">{d(x.createdAt)} <StatusPill s={x.status ?? "new"} /></span></div>
          {x.subject && <p className="mt-1 text-sm font-semibold">{x.subject}</p>}
          <p className="mt-1 whitespace-pre-line text-sm">{x.message}</p>
          <div className="mt-2 flex gap-2">{["read", "archived"].filter((s) => s !== x.status).map((s) => <OpButton key={s} body={{ op: "lead.status", kind: "contact", id: String(x._id), status: s }}>{s}</OpButton>)}</div>
        </li>
      ))}
    </ul>
  );
}

async function Wholesale() {
  const items = await WholesaleInquiry.find().sort({ createdAt: -1 }).limit(100).lean();
  return (
    <ul className="space-y-3">
      {items.length === 0 && <li className="rounded-2xl bg-white p-8 text-center text-muted">Sin consultas.</li>}
      {items.map((x) => (
        <li key={String(x._id)} className="rounded-2xl border border-line bg-white p-4 shadow-card">
          <div className="flex flex-wrap justify-between gap-2"><p className="font-semibold">{x.name} {x.business && `(${x.business})`} · {x.city}</p><span className="flex items-center gap-2 text-xs text-muted">{d(x.createdAt)} <StatusPill s={x.status ?? "new"} /></span></div>
          <p className="text-sm">{x.email} · {x.phone}</p>
          <p className="mt-1 whitespace-pre-line text-sm">{x.message}</p>
          <div className="mt-2 flex gap-2">{["contacted", "closed"].filter((s) => s !== x.status).map((s) => <OpButton key={s} body={{ op: "lead.status", kind: "wholesale", id: String(x._id), status: s }}>{s}</OpButton>)}</div>
        </li>
      ))}
    </ul>
  );
}

async function Subs() {
  const items = await Subscriber.find().sort({ createdAt: -1 }).limit(300).lean();
  return (
    <div className="overflow-x-auto rounded-2xl border border-line bg-white shadow-card">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="bg-soft text-xs uppercase text-muted"><tr><th className="p-3">Correo</th><th className="p-3">WhatsApp</th><th className="p-3">Origen</th><th className="p-3">Consentimiento</th><th className="p-3">Estado</th></tr></thead>
        <tbody className="divide-y divide-line">
          {items.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-muted">Sin suscriptores.</td></tr>}
          {items.map((x) => (
            <tr key={String(x._id)}>
              <td className="p-3">{x.email}</td><td className="p-3">{x.whatsapp || "—"}</td><td className="p-3">{x.source}</td><td className="p-3 text-xs">{d(x.consentAt)}</td>
              <td className="p-3"><OpButton body={{ op: "lead.status", kind: "subscriber", id: String(x._id), status: x.active ? "inactive" : "active" }}>{x.active ? "Activo · dar de baja" : "Inactivo · reactivar"}</OpButton></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
