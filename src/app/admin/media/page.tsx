import Image from "next/image";
import { connectDB } from "@/lib/db";
import { StoredUpload } from "@/models/content";
import { isUploadReferenced } from "@/lib/admin";
import { OpButton } from "@/components/admin/OpButton";
import { MediaUploader } from "@/components/admin/MediaUploader";

const FOLDERS = ["products", "gallery", "pages", "misc"];
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export default async function MediaAdmin({ searchParams }: { searchParams: Promise<{ folder?: string; q?: string; page?: string }> }) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  await connectDB();
  const filter: Record<string, unknown> = {};
  if (sp.folder && FOLDERS.includes(sp.folder)) filter.folder = sp.folder;
  if (sp.q) filter.filename = new RegExp(esc(sp.q.slice(0, 60)), "i");
  const [files, total] = await Promise.all([
    StoredUpload.find(filter).sort({ createdAt: -1 }).skip((page - 1) * 48).limit(48).select("folder filename size mimeType createdAt").lean(),
    StoredUpload.countDocuments(filter),
  ]);
  const usage = await Promise.all(files.map((f) => isUploadReferenced(`/api/uploads/${f.folder}/${f.filename}`)));
  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-extrabold">Biblioteca de medios ({total})</h1>
      <MediaUploader />
      <form className="flex flex-wrap gap-2 rounded-2xl bg-white p-3 shadow-card">
        <select name="folder" defaultValue={sp.folder ?? ""} className="h-10 rounded-lg border border-line px-2 text-sm"><option value="">Todas las carpetas</option>{FOLDERS.map((f) => <option key={f}>{f}</option>)}</select>
        <input name="q" defaultValue={sp.q} placeholder="Nombre de archivo" className="h-10 flex-1 rounded-lg border border-line px-3 text-sm" />
        <button className="h-10 rounded-lg bg-navy px-4 text-sm font-bold text-white">Buscar</button>
      </form>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
        {files.map((f, i) => {
          const url = `/api/uploads/${f.folder}/${f.filename}`;
          return (
            <li key={String(f._id)} className="overflow-hidden rounded-xl border border-line bg-white shadow-card">
              <div className="relative aspect-square bg-soft"><Image src={url} alt="" fill sizes="200px" className="object-cover" /></div>
              <div className="space-y-1 p-2 text-xs">
                <p className="truncate font-semibold" title={f.filename}>{f.folder}/{f.filename}</p>
                <p className="text-muted">{Math.round(f.size / 1024)} KB · {usage[i] ? "En uso" : "Sin uso"}</p>
                <input readOnly value={url} aria-label="URL" className="w-full rounded border border-line px-1 py-0.5" />
                {!usage[i] && <OpButton variant="red" confirmMsg="¿Eliminar imagen definitivamente?" body={{ op: "media.delete", id: String(f._id) }}>Eliminar</OpButton>}
              </div>
            </li>
          );
        })}
      </ul>
      {total > page * 48 && <a href={`/admin/media?${new URLSearchParams({ ...(sp.folder ? { folder: sp.folder } : {}), ...(sp.q ? { q: sp.q } : {}), page: String(page + 1) })}`} className="inline-block rounded-lg border border-line bg-white px-4 py-2 text-sm font-semibold">Siguiente página</a>}
    </div>
  );
}
