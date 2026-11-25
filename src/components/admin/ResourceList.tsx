"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { RESOURCES, type Field } from "@/config/admin-resources";
import { getPath } from "./FieldInput";

type Rec = Record<string, unknown> & { _id: string };

function Cell({ f, v }: { f: Field; v: unknown }) {
  if (f.type === "image" || f.type === "images") {
    const src = Array.isArray(v) ? v[0] : v;
    return src ? <Image src={String(src)} alt="" width={40} height={40} className="size-10 rounded-md bg-soft object-cover" /> : <span className="block size-10 rounded-md bg-soft" />;
  }
  if (f.type === "boolean") return <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${v ? "bg-wa/10 text-wa" : "bg-soft text-muted"}`}>{v ? "Sí" : "No"}</span>;
  if (f.type === "money") return <>{v == null ? "—" : `$${(Number(v) / 100).toFixed(2)}`}</>;
  if (f.type === "l10n") return <>{(v as { es?: string })?.es ?? ""}</>;
  if (f.type === "date") return <>{v ? new Date(String(v)).toLocaleString("es-EC") : "—"}</>;
  if (f.type === "select") return <>{f.options?.find((o) => o.value === v)?.label ?? String(v ?? "")}</>;
  if (f.type === "ref") return <span className="text-xs text-muted">{v ? String(v).slice(-6) : "—"}</span>;
  return <>{String(v ?? "")}</>;
}

export function ResourceList({ resource }: { resource: string }) {
  const res = RESOURCES[resource];
  const cols = res.fields.filter((f) => f.table);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<{ items: Rec[]; total: number; pages: number } | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/admin/r/${resource}?page=${page}&q=${encodeURIComponent(q)}`, { signal: ctrl.signal }).then((r) => r.json()).then((d) => d.success && setData(d)).catch(() => {});
    }, 200);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [resource, page, q]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-extrabold">{res.label}</h1>
        <Link href={`/admin/content/${resource}/new`} className="gold-gradient flex h-10 items-center gap-1.5 rounded-lg px-4 text-sm font-bold text-navy"><Plus className="size-4" />Nuevo</Link>
      </div>
      {res.search && (
        <label className="flex h-10 max-w-sm items-center gap-2 rounded-lg border border-line bg-white px-3">
          <Search className="size-4 text-muted" aria-hidden /><span className="sr-only">Buscar</span>
          <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Buscar..." className="flex-1 bg-transparent text-sm outline-none" />
        </label>
      )}
      <div className="overflow-x-auto rounded-2xl border border-line bg-white shadow-card">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-soft text-xs uppercase text-muted"><tr>{cols.map((c) => <th key={c.name} className="p-3">{c.label}</th>)}<th className="p-3" /></tr></thead>
          <tbody className="divide-y divide-line">
            {!data ? (
              <tr><td colSpan={cols.length + 1} className="p-6"><div className="h-6 animate-pulse rounded bg-soft" /></td></tr>
            ) : data.items.length === 0 ? (
              <tr><td colSpan={cols.length + 1} className="p-8 text-center text-muted">Sin registros todavía.</td></tr>
            ) : data.items.map((it) => (
              <tr key={it._id} className="hover:bg-soft/60">
                {cols.map((c) => <td key={c.name} className="p-3"><Cell f={c} v={getPath(it, c.name)} /></td>)}
                <td className="p-3 text-right"><Link href={`/admin/content/${resource}/${it._id}`} className="font-bold text-navy hover:underline">Editar</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {data && data.pages > 1 && (
        <div className="flex items-center justify-end gap-2 text-sm">
          <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-lg border border-line px-3 py-1.5 disabled:opacity-40">Anterior</button>
          <span>{page} / {data.pages} · {data.total}</span>
          <button disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)} className="rounded-lg border border-line px-3 py-1.5 disabled:opacity-40">Siguiente</button>
        </div>
      )}
    </div>
  );
}
