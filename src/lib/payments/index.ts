import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Card payment provider adapter layer.
 * Candidates for Ecuador: PayPhone, Kushki, Datafast. NONE is wired to live credentials yet:
 * the client must confirm the provider and supply merchant credentials. Until then
 * `getCardProvider()` returns null and card checkout is hidden/disabled.
 *
 * Rules enforced by the order service regardless of provider:
 *  - card data never touches our server (hosted checkout / tokenization only)
 *  - an order is marked paid ONLY from a verified webhook or server-side status check, never from a redirect
 *  - webhook events are idempotent (WebhookEvent unique eventId)
 */
export type InitResult = { redirectUrl: string; providerReference: string };
export type StatusResult = { status: "paid" | "failed" | "pending" | "cancelled" | "refunded"; providerReference: string; raw?: unknown };

export interface CardProvider {
  id: "payphone" | "kushki" | "datafast";
  sandbox: boolean;
  /** Create a hosted payment session for an order. */
  initiate(input: { orderRef: string; amountCents: number; email: string; returnUrl: string; cancelUrl: string }): Promise<InitResult>;
  /** Authoritative server-to-server status lookup (used for reconciliation). */
  getStatus(providerReference: string): Promise<StatusResult>;
  /** Verify signature and parse webhook. Returns null if signature invalid. */
  parseWebhook(rawBody: string, headers: Headers): Promise<{ eventId: string; providerReference: string; orderRef: string; status: StatusResult["status"] } | null>;
  refund?(providerReference: string, amountCents: number): Promise<{ ok: boolean }>;
}

export function isCardConfigured() {
  return Boolean(process.env.PAYMENT_PROVIDER && process.env.PAYMENT_API_KEY && process.env.PAYMENT_SECRET_KEY && process.env.PAYMENT_WEBHOOK_SECRET);
}

/** Generic HMAC-SHA256 verifier helper for provider adapters. */
export function verifyHmac(rawBody: string, signature: string | null, secret: string) {
  if (!signature) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature.replace(/^sha256=/, ""));
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Returns the configured provider adapter, or null.
 * Adapters are intentionally not implemented against undocumented assumptions:
 * implement `src/lib/payments/<provider>.ts` after confirming the provider's current API docs.
 */
export async function getCardProvider(): Promise<CardProvider | null> {
  if (!isCardConfigured()) return null;
  const id = process.env.PAYMENT_PROVIDER;
  console.warn(`[payments] PAYMENT_PROVIDER="${id}" is set but no adapter is implemented yet — card payments stay disabled.`);
  return null;
}
