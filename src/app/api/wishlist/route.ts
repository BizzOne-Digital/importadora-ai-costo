import { NextResponse } from "next/server";
import { z } from "zod";
import { ok, parseJson, route, objectId } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { Wishlist } from "@/models/users";
import { Product } from "@/models/catalog";
import { CARD_FIELDS } from "@/services/products";

export const runtime = "nodejs";

export const PUT = route({ auth: "user" }, async (req, _c, user) => {
  const b = await parseJson(req, z.object({ products: z.array(objectId).max(200), merge: z.boolean().optional() }));
  let ids = b.products;
  if (b.merge) {
    const cur = await Wishlist.findOne({ user: user!.id }).lean();
    ids = [...new Set([...(cur?.products ?? []).map(String), ...ids])].slice(0, 200);
  }
  await Wishlist.updateOne({ user: user!.id }, { products: ids }, { upsert: true });
  return ok({ products: ids });
});

/** Public card data for a list of ids (used by the wishlist page for guests and users). */
export async function GET(req: Request) {
  const ids = (new URL(req.url).searchParams.get("ids") ?? "").split(",").filter((x) => /^[a-f0-9]{24}$/i.test(x)).slice(0, 200);
  if (!ids.length) return NextResponse.json({ products: [] });
  await connectDB();
  const docs = await Product.find({ _id: { $in: ids }, status: "published" }).select(CARD_FIELDS).populate("brand", "name slug").lean();
  const products = (JSON.parse(JSON.stringify(docs)) as { variants?: { stock: number }[]; stock: number }[]).map((p) => ({
    ...p,
    stock: p.variants?.length ? p.variants.reduce((a, v) => a + v.stock, 0) : p.stock,
    hasVariants: !!p.variants?.length,
  }));
  return NextResponse.json({ products });
}
