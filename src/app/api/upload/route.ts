import { HttpError, ok, route, audit } from "@/lib/api";
import { isUploadFolder, MAX_UPLOAD_BYTES, saveUpload } from "@/lib/uploads";

export const runtime = "nodejs";

const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/gif"];

export const POST = route({ auth: "staff" }, async (req, _ctx, user) => {
  const form = await req.formData().catch(() => null);
  if (!form) throw new HttpError(400, "Invalid form data");
  const file = form.get("file");
  const folder = String(form.get("folder") ?? "");
  if (!isUploadFolder(folder)) throw new HttpError(400, "Invalid folder");
  if (!(file instanceof File)) throw new HttpError(400, "File is required");
  if (!ALLOWED.includes(file.type)) throw new HttpError(415, "Only JPEG, PNG, WEBP or GIF images are allowed");
  if (file.size > MAX_UPLOAD_BYTES) throw new HttpError(413, `Maximum size is ${MAX_UPLOAD_BYTES / 1024 / 1024}MB`);
  const buf = Buffer.from(await file.arrayBuffer());
  try {
    const saved = await saveUpload(folder, buf, file.type);
    await audit(user, "upload", "StoredUpload", saved.filename, { folder, size: saved.size });
    return ok(saved);
  } catch (e) {
    throw new HttpError(415, (e as Error).message);
  }
});
