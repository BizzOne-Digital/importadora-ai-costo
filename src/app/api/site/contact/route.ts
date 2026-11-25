import { NextResponse } from "next/server";
import { getSettings } from "@/services/site";

export const runtime = "nodejs";

/** Public contact info for client components (no secrets). */
export async function GET() {
  const s = await getSettings();
  return NextResponse.json({ whatsapp: s.contact.whatsapp, phone: s.contact.phone, email: s.contact.email }, { headers: { "Cache-Control": "public, s-maxage=300" } });
}
