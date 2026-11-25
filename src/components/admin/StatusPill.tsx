export function StatusPill({ s }: { s: string }) {
  const tone = ["paid", "delivered", "confirmed", "active", "completed"].includes(s) ? "bg-wa/10 text-wa" : ["failed", "cancelled", "refunded", "returned", "expired"].includes(s) ? "bg-promo/10 text-promo" : s === "awaiting_verification" ? "bg-gold/30 text-navy" : "bg-soft text-ink";
  return <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${tone}`}>{s}</span>;
}
