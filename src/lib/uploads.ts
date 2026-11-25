import "server-only";
import { randomBytes } from "node:crypto";
import { StoredUpload } from "@/models/content";

export const UPLOAD_FOLDERS = ["products", "gallery", "pages", "misc"] as const;
export type UploadFolder = (typeof UPLOAD_FOLDERS)[number];

export const MAX_UPLOAD_BYTES = Number(process.env.UPLOAD_MAX_SIZE_MB || 8) * 1024 * 1024;
/** Vercel serverless request bodies are capped at ~4.5MB; the client compresses before upload. */
export const PLATFORM_BODY_LIMIT = 4.5 * 1024 * 1024;

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" };

/** Detect the real image type from magic bytes; never trust the declared MIME. */
export function sniffImage(buf: Buffer): keyof typeof EXT | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  if (buf.toString("ascii", 0, 4) === "GIF8") return "image/gif";
  return null;
}

export const isUploadFolder = (f: string): f is UploadFolder => (UPLOAD_FOLDERS as readonly string[]).includes(f);

export async function saveUpload(folder: UploadFolder, buf: Buffer, declaredMime: string) {
  const mime = sniffImage(buf);
  if (!mime || mime !== declaredMime) throw new Error("Unsupported or mismatched image type");
  if (buf.length > MAX_UPLOAD_BYTES) throw new Error("File too large");
  const filename = `${Date.now()}-${randomBytes(6).toString("hex")}.${EXT[mime]}`;
  await StoredUpload.create({ folder, filename, mimeType: mime, size: buf.length, data: buf });
  return { url: `/api/uploads/${folder}/${filename}`, filename, size: buf.length, folder };
}

/** Parse an /api/uploads/<folder>/<filename> URL. */
export function parseUploadUrl(url?: string | null) {
  const m = url?.match(/^\/api\/uploads\/([a-z]+)\/([A-Za-z0-9.-]+)$/);
  if (!m || !isUploadFolder(m[1])) return null;
  return { folder: m[1], filename: m[2] };
}

/**
 * Delete a stored upload when it is replaced/removed.
 * `stillReferenced` lets callers skip deletion if another document still uses the URL.
 */
export async function deleteUploadByUrl(url?: string | null, stillReferenced?: (url: string) => Promise<boolean>) {
  const p = parseUploadUrl(url);
  if (!p || !url) return false;
  if (stillReferenced && (await stillReferenced(url))) return false;
  const r = await StoredUpload.deleteOne(p);
  return r.deletedCount === 1;
}
