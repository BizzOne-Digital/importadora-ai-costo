import Link from "next/link";
import { connectDB } from "@/lib/db";
import { Review } from "@/models/catalog";
import { OpButton } from "@/components/admin/OpButton";
import { StatusPill } from "@/components/admin/StatusPill";

export default async function ReviewsAdmin({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const sp = await searchParams;
  const status = ["pending", "approved", "rejected"].includes(sp.status ?? "") ? sp.status! : "pending";
  await connectDB();
  const reviews = await Review.find({ status }).sort({ createdAt: -1 }).limit(100).populate("product", "name slug").lean();
  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-extrabold">Opiniones</h1>
      <nav className="flex gap-1">
        {["pending", "approved", "rejected"].map((s) => <Link key={s} href={`/admin/reviews?status=${s}`} className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${s === status ? "bg-navy text-white" : "bg-white"}`}>{s}</Link>)}
      </nav>
      <ul className="space-y-3">
        {reviews.length === 0 && <li className="rounded-2xl bg-white p-8 text-center text-muted shadow-card">Sin opiniones en este estado.</li>}
        {reviews.map((r) => (
          <li key={String(r._id)} className="rounded-2xl border border-line bg-white p-4 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)} · {r.authorName} {r.verifiedPurchase && <span className="text-xs text-wa">(compra verificada)</span>}</p>
              <StatusPill s={r.status} />
            </div>
            <p className="mt-1 text-sm text-muted">{(r.product as { name?: { es?: string } })?.name?.es}</p>
            <p className="mt-2 whitespace-pre-line text-sm">{r.text}</p>
            <div className="mt-3 flex gap-2">
              {r.status !== "approved" && <OpButton variant="green" body={{ op: "review.moderate", id: String(r._id), action: "approved" }}>Aprobar</OpButton>}
              {r.status !== "rejected" && <OpButton body={{ op: "review.moderate", id: String(r._id), action: "rejected" }}>Rechazar</OpButton>}
              <OpButton variant="red" confirmMsg="¿Eliminar opinión?" body={{ op: "review.moderate", id: String(r._id), action: "delete" }}>Eliminar</OpButton>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
