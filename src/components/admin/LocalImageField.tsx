"use client";
import { useId, useRef, useState } from "react";
import Image from "next/image";
import { ImagePlus, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";

type Folder = "products" | "gallery" | "pages" | "misc";
const TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];
const MAX_BYTES = 8 * 1024 * 1024; // server limit
const DIRECT_LIMIT = 4 * 1024 * 1024; // keep request below the ~4.5MB serverless body cap
const MAX_DIM = 2400;

/** Downscale/re-encode large images to WebP in the browser before upload (GIFs are kept as-is). */
async function prepare(file: File): Promise<File> {
  if (file.type === "image/gif") return file;
  const bmp = await createImageBitmap(file).catch(() => null);
  if (!bmp) return file;
  const scale = Math.min(1, MAX_DIM / Math.max(bmp.width, bmp.height));
  if (scale === 1 && file.size <= DIRECT_LIMIT / 2) return file;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  for (const q of [0.86, 0.78, 0.68, 0.55]) {
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", q));
    if (blob && blob.size <= DIRECT_LIMIT) return new File([blob], file.name.replace(/\.\w+$/, ".webp"), { type: "image/webp" });
  }
  return file;
}

export async function uploadImage(file: File, folder: Folder): Promise<string> {
  if (!TYPES.includes(file.type)) throw new Error("Formato no permitido (JPG, PNG, WEBP o GIF)");
  if (file.size > MAX_BYTES) throw new Error("La imagen supera 8MB");
  const ready = await prepare(file);
  if (ready.size > DIRECT_LIMIT) throw new Error("La imagen sigue siendo muy grande tras comprimirla (máx. ~4MB en subida directa)");
  const fd = new FormData();
  fd.append("file", ready);
  fd.append("folder", folder);
  const r = await fetch("/api/upload", { method: "POST", body: fd });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.success) throw new Error(d.error || "Error al subir");
  return d.url as string;
}

/**
 * Reusable admin image field. `onChange` returns the saved public URL ("" when removed).
 * Old uploads are deleted server-side when the document is saved and no longer references them.
 */
export function LocalImageField({ value, onChange, folder = "misc", label, required }: { value: string; onChange: (url: string) => void; folder?: Folder; label?: string; required?: boolean }) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function pick(f?: File) {
    if (!f) return;
    setBusy(true);
    try {
      const url = await uploadImage(f, folder);
      onChange(url);
      toast.success("Imagen subida");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div>
      {label && <label htmlFor={id} className="mb-1 block text-sm font-semibold">{label}{required && <span className="text-promo"> *</span>}</label>}
      <div className="flex items-center gap-3">
        <div className="relative size-24 shrink-0 overflow-hidden rounded-lg border border-line bg-soft">
          {value ? <Image src={value.startsWith("/uploads/") ? "/images/placeholders/product.svg" : value} alt="" fill sizes="96px" className="object-cover" /> : <ImagePlus className="absolute inset-0 m-auto size-8 text-muted" aria-hidden />}
          {busy && <div className="absolute inset-0 grid place-items-center bg-white/70"><span className="size-6 animate-spin rounded-full border-2 border-navy border-t-transparent" /></div>}
        </div>
        <div className="flex flex-col gap-2">
          <input ref={input} id={id} type="file" accept={TYPES.join(",")} className="sr-only" onChange={(e) => pick(e.target.files?.[0])} disabled={busy} />
          <button type="button" onClick={() => input.current?.click()} disabled={busy} className="flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-sm font-semibold hover:bg-soft disabled:opacity-50">
            {value ? <RefreshCw className="size-4" aria-hidden /> : <ImagePlus className="size-4" aria-hidden />}{busy ? "Subiendo..." : value ? "Reemplazar" : "Subir imagen"}
          </button>
          {value && (
            <button type="button" onClick={() => onChange("")} disabled={busy} className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold text-promo hover:bg-promo/5">
              <Trash2 className="size-4" aria-hidden />Quitar
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
