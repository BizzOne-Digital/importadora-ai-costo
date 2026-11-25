"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { Trash2, ArrowLeft } from "lucide-react";
import { RESOURCES } from "@/config/admin-resources";
import { FieldInput, getPath, setPath } from "./FieldInput";

type Rec = Record<string, unknown>;

export function ResourceForm({ resource, initial, id }: { resource: string; initial: Rec | null; id?: string }) {
  const res = RESOURCES[resource];
  const router = useRouter();
  const defaults = Object.fromEntries(res.fields.filter((f) => f.default !== undefined).map((f) => [f.name, f.default]));
  const [doc, setDoc] = useState<Rec>(initial ?? defaults);
  const [busy, setBusy] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await fetch(id ? `/api/admin/r/${resource}/${id}` : `/api/admin/r/${resource}`, { method: id ? "PATCH" : "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(doc) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Error");
      toast.success("Guardado");
      if (!id) router.replace(`/admin/content/${resource}/${d.item._id}`);
      else { setDoc(d.item); router.refresh(); }
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!id || !confirm(`¿Eliminar este ${res.singular.toLowerCase()}? Esta acción no se puede deshacer.`)) return;
    const r = await fetch(`/api/admin/r/${resource}/${id}`, { method: "DELETE" });
    const d = await r.json();
    if (!r.ok) return toast.error(d.error || "Error");
    toast.success("Eliminado");
    router.replace(`/admin/content/${resource}`);
  }

  const wide = (t: string) => ["l10n", "l10nArea", "array", "images", "refs"].includes(t);
  return (
    <form onSubmit={save} className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href={`/admin/content/${resource}`} className="grid size-9 place-items-center rounded-lg border border-line bg-white hover:bg-soft" aria-label="Volver"><ArrowLeft className="size-4" /></Link>
          <h1 className="font-display text-2xl font-extrabold">{id ? `Editar ${res.singular.toLowerCase()}` : `Nuevo ${res.singular.toLowerCase()}`}</h1>
        </div>
        <div className="flex gap-2">
          {id && <button type="button" onClick={remove} className="flex h-10 items-center gap-1.5 rounded-lg border border-promo px-4 text-sm font-bold text-promo hover:bg-promo/5"><Trash2 className="size-4" />Eliminar</button>}
          <button disabled={busy} className="h-10 rounded-lg bg-navy px-6 text-sm font-bold text-white disabled:opacity-60">{busy ? "Guardando..." : "Guardar"}</button>
        </div>
      </div>
      <div className="grid gap-5 rounded-2xl border border-line bg-white p-5 shadow-card md:grid-cols-2">
        {res.fields.map((f) => (
          <div key={f.name} className={wide(f.type) ? "md:col-span-2" : ""}>
            <FieldInput f={f} doc={doc} value={getPath(doc, f.name)} onChange={(v) => setDoc((d) => setPath(d, f.name, v))} />
          </div>
        ))}
      </div>
      {resource === "products" && id && <p className="text-sm text-muted">El stock de productos existentes se ajusta desde <Link href="/admin/inventory" className="font-semibold text-navy underline">Inventario</Link> para mantener el historial.</p>}
    </form>
  );
}
