import { HttpError, route, audit } from "@/lib/api";
import { PrivatePaymentReceipt } from "@/models/commerce";

export const runtime = "nodejs";

/** Private receipt download — staff only, never cached publicly. */
export const GET = route<{ params: Promise<{ id: string }> }>({ auth: "staff" }, async (_req, ctx, user) => {
  const { id } = await ctx.params;
  if (!/^[a-f0-9]{24}$/i.test(id)) throw new HttpError(404, "Not found");
  const r = await PrivatePaymentReceipt.findById(id).select("+data mimeType size").lean();
  if (!r) throw new HttpError(404, "Not found");
  await audit(user, "receipt.view", "PrivatePaymentReceipt", id);
  const body = new Uint8Array((r.data as unknown as { buffer: ArrayBuffer }).buffer ?? r.data);
  return new Response(body, {
    headers: {
      "Content-Type": r.mimeType,
      "Content-Length": String(body.byteLength),
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": "inline",
      "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; object-src 'self'",
    },
  });
});
