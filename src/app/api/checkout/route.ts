import { HttpError, ok, parseJson, rateLimit, route } from "@/lib/api";
import { checkoutSchema } from "@/lib/validation";
import { createOrder } from "@/services/orders";
import { getCardProvider } from "@/lib/payments";
import { Payment } from "@/models/commerce";
import { siteUrl } from "@/config/site";

export const runtime = "nodejs";

export const POST = route({}, async (req, _c, user) => {
  await rateLimit("checkout", 10, 600);
  const b = await parseJson(req, checkoutSchema);
  const provider = b.paymentMethod === "card" ? await getCardProvider() : null;
  if (b.paymentMethod === "card" && !provider) throw new HttpError(503, "Card payments are not available yet");

  const order = await createOrder({ ...b, userId: user?.id ?? null });

  let redirectUrl: string | null = null;
  if (provider) {
    const init = await provider.initiate({
      orderRef: order.reference,
      amountCents: order.totalCents,
      email: b.customer.email,
      returnUrl: `${siteUrl()}/order-success?ref=${order.reference}&t=${order.trackingToken}`,
      cancelUrl: `${siteUrl()}/checkout?cancelled=1`,
    });
    await Payment.updateOne({ order: order._id }, { provider: provider.id, providerReference: init.providerReference, sandbox: provider.sandbox, status: "processing" });
    redirectUrl = init.redirectUrl; // marked paid only by a verified webhook
  }
  return ok({ reference: order.reference, token: order.trackingToken, redirectUrl });
});
