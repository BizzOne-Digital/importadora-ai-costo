import { NextResponse } from "next/server";
import { getShippingRules, getSettings } from "@/services/site";

export const runtime = "nodejs";

/** Public shipping options + which payment methods are actually configured. */
export async function GET() {
  const [rules, s] = await Promise.all([getShippingRules(), getSettings()]);
  return NextResponse.json({
    rules: rules.map((r) => ({ _id: r._id, name: r.name, province: r.province, cities: r.cities, rateCents: r.rateCents, etaDays: r.etaDays, method: r.method })),
    freeThresholdCents: s.shipping.freeThresholdCents,
    payments: { card: s.payments.cardEnabled, qr: s.payments.qrEnabled, sandbox: process.env.PAYMENT_SANDBOX === "true" },
  });
}
