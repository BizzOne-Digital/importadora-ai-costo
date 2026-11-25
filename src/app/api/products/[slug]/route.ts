import { NextResponse } from "next/server";
import { getProductBySlug } from "@/services/products";

export const runtime = "nodejs";

/** Public product JSON (quick view). Served from the tagged data cache. */
export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const data = await getProductBySlug(slug.slice(0, 120));
  if (!data) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ product: data.product }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=600" } });
}
