import { connectDB } from "@/lib/db";
import { isUploadFolder } from "@/lib/uploads";
import { StoredUpload } from "@/models/content";

export const runtime = "nodejs";

export async function GET(_req: Request, ctx: { params: Promise<{ folder: string; filename: string }> }) {
  const { folder, filename } = await ctx.params;
  if (!isUploadFolder(folder) || filename.includes("..") || filename.includes("/") || !/^[A-Za-z0-9.-]{1,100}$/.test(filename)) {
    return new Response("Not found", { status: 404 });
  }
  await connectDB();
  const doc = await StoredUpload.findOne({ folder, filename }).select("mimeType size data").lean();
  if (!doc) return new Response("Not found", { status: 404 });
  const body = new Uint8Array((doc.data as unknown as { buffer: ArrayBuffer }).buffer ?? doc.data);
  return new Response(body, {
    headers: {
      "Content-Type": doc.mimeType,
      "Content-Length": String(body.byteLength),
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'",
    },
  });
}
