"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { LocalImageField } from "./LocalImageField";

type Folder = "products" | "gallery" | "pages" | "misc";

export function MediaUploader() {
  const router = useRouter();
  const [folder, setFolder] = useState<Folder>("gallery");
  const [url, setUrl] = useState("");
  return (
    <div className="flex flex-wrap items-end gap-4 rounded-2xl border border-line bg-white p-4 shadow-card">
      <label className="text-sm font-semibold">Carpeta
        <select value={folder} onChange={(e) => setFolder(e.target.value as Folder)} className="ml-2 h-9 rounded-lg border border-line px-2">
          {["products", "gallery", "pages", "misc"].map((f) => <option key={f}>{f}</option>)}
        </select>
      </label>
      <LocalImageField value={url} folder={folder} label="Subir nueva imagen" onChange={(u) => { setUrl(u); router.refresh(); }} />
      {url && <input readOnly value={url} aria-label="URL" className="h-9 min-w-64 flex-1 rounded-lg border border-line px-2 text-sm" />}
    </div>
  );
}
