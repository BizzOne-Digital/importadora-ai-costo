"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import { Plus, Trash2, X, ArrowUp } from "lucide-react";
import type { Field } from "@/config/admin-resources";
import { slugify } from "@/lib/format";
import { LocalImageField, uploadImage } from "./LocalImageField";
import { toast } from "sonner";

const inputCls = "h-10 w-full rounded-lg border border-line bg-white px-3 text-sm outline-none focus:border-navy focus:ring-2 focus:ring-gold/40";
type V = unknown;
type Rec = Record<string, unknown>;

export const getPath = (o: Rec, p: string): V => p.split(".").reduce<V>((a, k) => (a && typeof a === "object" ? (a as Rec)[k] : undefined), o);
export function setPath(o: Rec, p: string, v: V): Rec {
  const ks = p.split(".");
  const copy = { ...o };
  let cur = copy;
  for (const k of ks.slice(0, -1)) { cur[k] = { ...((cur[k] as Rec) ?? {}) }; cur = cur[k] as Rec; }
  cur[ks[ks.length - 1]] = v;
  return copy;
}

const toDate = (v: V) => (v ? new Date(String(v)).toISOString().slice(0, 16) : "");

export function FieldInput({ f, value, onChange, doc }: { f: Field; value: V; onChange: (v: V) => void; doc: Rec }) {
  const label = <span className="mb-1 block text-sm font-semibold">{f.label}{f.required && <span className="text-promo"> *</span>}</span>;
  const help = f.help && <span className="mt-1 block text-xs text-muted">{f.help}</span>;
  switch (f.type) {
    case "text":
      return <label className="block">{label}<input className={inputCls} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} required={f.required} />{help}</label>;
    case "textarea":
      return <label className="block">{label}<textarea className={`${inputCls} h-28 py-2`} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} />{help}</label>;
    case "slug":
      return (
        <label className="block">{label}
          <div className="flex gap-2">
            <input className={inputCls} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} required={f.required} />
            {f.from && <button type="button" onClick={() => onChange(slugify(String(getPath(doc, f.from!) ?? "")))} className="shrink-0 rounded-lg border border-line px-3 text-xs font-semibold hover:bg-soft">Generar</button>}
          </div>{help}
        </label>
      );
    case "l10n": case "l10nArea": {
      const v = (value ?? {}) as { es?: string; en?: string };
      const Tag = f.type === "l10n" ? "input" : "textarea";
      const cls = f.type === "l10n" ? inputCls : `${inputCls} h-32 py-2`;
      return (
        <div>{label}
          <div className="grid gap-2 md:grid-cols-2">
            <Tag className={cls} placeholder="Español" aria-label={`${f.label} (ES)`} value={v.es ?? ""} onChange={(e) => onChange({ ...v, es: e.target.value })} />
            <Tag className={cls} placeholder="English" aria-label={`${f.label} (EN)`} value={v.en ?? ""} onChange={(e) => onChange({ ...v, en: e.target.value })} />
          </div>{help}
        </div>
      );
    }
    case "number":
      return <label className="block">{label}<input type="number" className={inputCls} value={value == null ? "" : String(value)} onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))} />{help}</label>;
    case "money":
      // UI in dollars, stored as integer cents
      return (
        <label className="block">{label}
          <input type="number" step="0.01" min="0" className={inputCls} value={value == null || value === "" ? "" : (Number(value) / 100).toString()}
            onChange={(e) => onChange(e.target.value === "" ? null : Math.round(Number(e.target.value) * 100))} />{help}
        </label>
      );
    case "boolean":
      return <label className="flex items-center gap-2 pt-6 text-sm font-semibold"><input type="checkbox" className="size-4 accent-navy" checked={!!value} onChange={(e) => onChange(e.target.checked)} />{f.label}</label>;
    case "select":
      return (
        <label className="block">{label}
          <select className={inputCls} value={String(value ?? f.default ?? "")} onChange={(e) => onChange(e.target.value)}>
            {!f.required && !f.default && <option value="">—</option>}
            {f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>{help}
        </label>
      );
    case "date":
      return <label className="block">{label}<input type="datetime-local" className={inputCls} value={toDate(value)} onChange={(e) => onChange(e.target.value ? new Date(e.target.value).toISOString() : null)} />{help}</label>;
    case "image":
      return <div><LocalImageField value={String(value ?? "")} onChange={onChange} folder={f.folder} label={f.label} required={f.required} />{help}</div>;
    case "images":
      return <ImagesField f={f} value={(value as string[]) ?? []} onChange={onChange} />;
    case "tags": {
      const arr = Array.isArray(value) ? (value as string[]) : [];
      return <label className="block">{label}<input className={inputCls} defaultValue={arr.join(", ")} onBlur={(e) => onChange(e.target.value.split(",").map((s) => s.trim()).filter(Boolean))} placeholder="separados por comas" />{help}</label>;
    }
    case "ref":
      return <RefPicker f={f} value={value ? [String(value)] : []} onChange={(v) => onChange(v[0] ?? "")} single />;
    case "refs":
      return <RefPicker f={f} value={(value as string[]) ?? []} onChange={onChange} />;
    case "array": {
      const arr = Array.isArray(value) ? (value as Rec[]) : [];
      return (
        <fieldset className="rounded-xl border border-line p-4">
          <legend className="px-1 text-sm font-bold">{f.label}</legend>{help}
          <div className="space-y-3">
            {arr.map((item, i) => (
              <div key={i} className="relative grid gap-3 rounded-lg bg-soft p-3 pr-10 md:grid-cols-2">
                {f.fields!.map((sf) => (
                  <div key={sf.name} className={sf.type === "l10nArea" || sf.type === "l10n" ? "md:col-span-2" : ""}>
                    <FieldInput f={sf} doc={item} value={getPath(item, sf.name)} onChange={(v) => onChange(arr.map((x, k) => (k === i ? setPath(x, sf.name, v) : x)))} />
                  </div>
                ))}
                <button type="button" aria-label="Eliminar" onClick={() => onChange(arr.filter((_, k) => k !== i))} className="absolute right-2 top-2 grid size-7 place-items-center rounded-md text-promo hover:bg-white"><Trash2 className="size-4" /></button>
              </div>
            ))}
          </div>
          <button type="button" onClick={() => onChange([...arr, Object.fromEntries(f.fields!.filter((sf) => sf.default !== undefined).map((sf) => [sf.name, sf.default]))])} className="mt-3 flex items-center gap-1 rounded-lg border border-dashed border-navy px-3 py-1.5 text-sm font-semibold text-navy"><Plus className="size-4" />Agregar</button>
        </fieldset>
      );
    }
  }
}

function ImagesField({ f, value, onChange }: { f: Field; value: string[]; onChange: (v: string[]) => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <div>
      <span className="mb-1 block text-sm font-semibold">{f.label}</span>
      <div className="flex flex-wrap gap-2">
        {value.map((u, i) => (
          <div key={u + i} className="group relative size-24 overflow-hidden rounded-lg border border-line bg-soft">
            <Image src={u} alt="" fill sizes="96px" className="object-cover" />
            {i === 0 && <span className="absolute left-1 top-1 rounded bg-navy px-1 text-[10px] font-bold text-white">Principal</span>}
            <div className="absolute inset-x-0 bottom-0 flex justify-between bg-black/50 p-1 opacity-0 transition group-hover:opacity-100 group-focus-within:opacity-100">
              {i > 0 ? <button type="button" aria-label="Mover al inicio" onClick={() => onChange([u, ...value.filter((_, k) => k !== i)])} className="text-white"><ArrowUp className="size-4" /></button> : <span />}
              <button type="button" aria-label="Quitar" onClick={() => onChange(value.filter((_, k) => k !== i))} className="text-white"><X className="size-4" /></button>
            </div>
          </div>
        ))}
        <label className={`grid size-24 cursor-pointer place-items-center rounded-lg border-2 border-dashed border-line text-xs font-semibold text-muted hover:border-navy ${busy ? "opacity-50" : ""}`}>
          {busy ? "Subiendo..." : "+ Imagen"}
          <input type="file" multiple accept="image/png,image/jpeg,image/webp,image/gif" className="sr-only" disabled={busy}
            onChange={async (e) => {
              const files = [...(e.target.files ?? [])];
              e.target.value = "";
              setBusy(true);
              const urls: string[] = [];
              for (const file of files) {
                try { urls.push(await uploadImage(file, f.folder ?? "products")); } catch (err) { toast.error(`${file.name}: ${(err as Error).message}`); }
              }
              if (urls.length) { onChange([...value, ...urls]); toast.success(`${urls.length} imagen(es) subida(s)`); }
              setBusy(false);
            }} />
        </label>
      </div>
      {f.help && <span className="mt-1 block text-xs text-muted">{f.help}</span>}
    </div>
  );
}

function RefPicker({ f, value, onChange, single }: { f: Field; value: string[]; onChange: (v: string[]) => void; single?: boolean }) {
  const [q, setQ] = useState("");
  const [opts, setOpts] = useState<{ value: string; label: string }[]>([]);
  const [labels, setLabels] = useState<Record<string, string>>({});
  const key = value.join(",");

  useEffect(() => {
    if (!key) return;
    fetch(`/api/admin/options/${f.ref}?ids=${key}`).then((r) => r.json()).then((d) => setLabels((l) => ({ ...l, ...Object.fromEntries((d.options ?? []).map((o: { value: string; label: string }) => [o.value, o.label])) }))).catch(() => {});
  }, [key, f.ref]);
  useEffect(() => {
    const t = setTimeout(() => {
      fetch(`/api/admin/options/${f.ref}?q=${encodeURIComponent(q)}${f.refFilter ? `&filter=${f.refFilter}` : ""}`).then((r) => r.json()).then((d) => setOpts(d.options ?? [])).catch(() => {});
    }, 200);
    return () => clearTimeout(t);
  }, [q, f.ref, f.refFilter]);

  return (
    <div>
      <span className="mb-1 block text-sm font-semibold">{f.label}{f.required && <span className="text-promo"> *</span>}</span>
      {value.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-1.5">
          {value.map((v) => (
            <span key={v} className="flex items-center gap-1 rounded-full bg-soft px-2.5 py-1 text-xs font-semibold">
              {labels[v] ?? v.slice(-6)}
              <button type="button" aria-label="Quitar" onClick={() => onChange(value.filter((x) => x !== v))}><X className="size-3.5" /></button>
            </span>
          ))}
        </div>
      )}
      {(!single || value.length === 0) && (
        <>
          <input className={inputCls} placeholder="Buscar..." value={q} onChange={(e) => setQ(e.target.value)} />
          <ul className="mt-1 max-h-40 overflow-auto rounded-lg border border-line">
            {opts.filter((o) => !value.includes(o.value)).slice(0, 20).map((o) => (
              <li key={o.value}><button type="button" onClick={() => { setLabels((l) => ({ ...l, [o.value]: o.label })); onChange(single ? [o.value] : [...value, o.value]); }} className="block w-full px-3 py-1.5 text-left text-sm hover:bg-soft">{o.label}</button></li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
