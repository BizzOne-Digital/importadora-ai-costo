"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { CreditCard, QrCode, Lock } from "lucide-react";
import { toast } from "sonner";
import { useT } from "@/components/providers/I18nProvider";
import { useStore } from "@/components/providers/StoreProvider";
import { Field, Select, TextArea, Button, postJson } from "@/components/forms/fields";
import { EC_PROVINCES } from "@/config/site";
import { formatMoney, safeImage, tr, whatsappLink } from "@/lib/format";
import { useQuote } from "@/components/cart/useQuote";
import { FreeShippingBar, Totals } from "@/components/cart/Summary";

type Rule = { _id: string; name: { es: string; en?: string }; province: string; cities: string[]; rateCents: number; etaDays: string; method: string };
type Prefill = { name: string; email: string; phone: string; whatsapp: string; address?: Record<string, string> } | null;

export function CheckoutForm({ prefill, signedIn, initialCoupon }: { prefill: Prefill; signedIn: boolean; initialCoupon: string }) {
  const { m, locale } = useT();
  const router = useRouter();
  const { cart, ready, clearCart } = useStore();
  const items = useMemo(() => cart.filter((l) => !l.savedForLater), [cart]);
  const [cfg, setCfg] = useState<{ rules: Rule[]; payments: { card: boolean; qr: boolean; sandbox: boolean } } | null>(null);
  const [f, setF] = useState({
    name: prefill?.name ?? "", email: prefill?.email ?? "", phone: prefill?.phone ?? "", whatsapp: prefill?.whatsapp ?? "",
    province: prefill?.address?.province ?? "", city: prefill?.address?.city ?? "", address: prefill?.address?.address ?? "",
    details: prefill?.address?.details ?? "", postalCode: prefill?.address?.postalCode ?? "", notes: "",
  });
  const [ruleId, setRuleId] = useState("");
  const [coupon] = useState(initialCoupon);
  const [method, setMethod] = useState<"card" | "bank_qr" | "">("");
  const [terms, setTerms] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  // One idempotency key per checkout attempt; protects against double submits/retries.
  const [idem] = useState(() => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`));

  useEffect(() => {
    fetch("/api/shipping").then((r) => r.json()).then((d) => {
      setCfg(d);
      if (d.payments.qr && !d.payments.card) setMethod("bank_qr");
      if (d.payments.card && !d.payments.qr) setMethod("card");
    }).catch(() => {});
  }, []);

  const rules = (cfg?.rules ?? []).filter((r) => (r.province === "*" || r.province === f.province) && (!r.cities.length || r.cities.includes(f.city)));
  const effectiveRule = rules.some((r) => r._id === ruleId) ? ruleId : rules[0]?._id ?? "";

  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email);
  const { data, loading } = useQuote(items, { email: emailOk ? f.email : undefined, couponCode: coupon || undefined, shippingRuleId: effectiveRule || undefined, province: f.province, city: f.city }, ready);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF((s) => ({ ...s, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    for (const k of ["name", "email", "phone", "province", "city", "address"] as const) if (!f[k].trim()) errs[k] = m.form.required;
    if (f.email && !emailOk) errs.email = m.form.invalidEmail;
    setErrors(errs);
    if (Object.keys(errs).length || !method || !effectiveRule || !terms) {
      toast.error(m.form.required);
      return;
    }
    setBusy(true);
    try {
      const r = await postJson<{ reference: string; token: string; redirectUrl: string | null }>("/api/checkout", {
        idempotencyKey: idem, items: items.map(({ productId, variantSku, qty }) => ({ productId, variantSku, qty })),
        customer: { name: f.name, email: f.email, phone: f.phone, whatsapp: f.whatsapp },
        shipping: { province: f.province, city: f.city, address: f.address, details: f.details, postalCode: f.postalCode },
        shippingRuleId: effectiveRule, couponCode: coupon, notes: f.notes, paymentMethod: method, acceptTerms: true, locale,
      });
      clearCart();
      if (r.redirectUrl) window.location.href = r.redirectUrl; // hosted card checkout
      else router.push(`/order-success?ref=${r.reference}&t=${r.token}`);
    } catch (err) {
      toast.error((err as Error).message || m.form.error);
      setBusy(false);
    }
  }

  if (ready && !items.length) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <p className="text-muted">{m.cart.empty}</p>
        <Link href="/products" className="gold-gradient mt-6 inline-flex rounded-lg px-6 py-3 font-bold text-navy">{m.cart.continue}</Link>
      </div>
    );
  }

  const noMethods = cfg && !cfg.payments.card && !cfg.payments.qr;
  return (
    <form onSubmit={submit} noValidate className="mx-auto grid max-w-[1200px] gap-6 px-3 py-8 sm:px-5 lg:grid-cols-[1fr_400px]">
      <div className="space-y-6">
        <h1 className="flex items-center gap-2 font-display text-2xl font-extrabold sm:text-3xl"><Lock className="size-6 text-navy" aria-hidden />{m.checkout.title}</h1>
        {!signedIn && <p className="text-sm text-muted">{m.checkout.guestNote} <Link href="/login?next=/checkout" className="font-bold text-navy underline">{m.checkout.login}</Link>.</p>}

        <fieldset className="grid gap-4 rounded-2xl border border-line bg-white p-5 shadow-card sm:grid-cols-2">
          <legend className="px-1 font-display text-lg font-extrabold">{m.checkout.contact}</legend>
          <Field label={m.form.name} name="name" required value={f.name} onChange={set("name")} error={errors.name} autoComplete="name" />
          <Field label={m.form.email} name="email" type="email" required value={f.email} onChange={set("email")} error={errors.email} autoComplete="email" />
          <Field label={m.form.phone} name="phone" type="tel" required value={f.phone} onChange={set("phone")} error={errors.phone} autoComplete="tel" />
          <Field label={`${m.form.whatsapp} (${m.form.optional})`} name="whatsapp" type="tel" value={f.whatsapp} onChange={set("whatsapp")} />
        </fieldset>

        <fieldset className="grid gap-4 rounded-2xl border border-line bg-white p-5 shadow-card sm:grid-cols-2">
          <legend className="px-1 font-display text-lg font-extrabold">{m.checkout.shippingAddress}</legend>
          <Select label={m.form.province} name="province" required value={f.province} onChange={set("province")} error={errors.province} placeholder={m.checkout.selectProvince} options={EC_PROVINCES.map((p) => ({ value: p, label: p }))} />
          <Field label={m.form.city} name="city" required value={f.city} onChange={set("city")} error={errors.city} autoComplete="address-level2" />
          <Field label={m.form.address} name="address" required value={f.address} onChange={set("address")} error={errors.address} autoComplete="street-address" className="sm:col-span-2" />
          <Field label={m.form.details} name="details" value={f.details} onChange={set("details")} />
          <Field label={m.form.postal} name="postalCode" value={f.postalCode} onChange={set("postalCode")} autoComplete="postal-code" />
          <TextArea label={m.form.notes} name="notes" value={f.notes} onChange={set("notes")} rows={2} className="sm:col-span-2" />
        </fieldset>

        <fieldset className="rounded-2xl border border-line bg-white p-5 shadow-card">
          <legend className="px-1 font-display text-lg font-extrabold">{m.checkout.shippingMethod}</legend>
          {!f.province ? <p className="text-sm text-muted">{m.checkout.selectProvince}</p> : rules.length === 0 ? (
            <p className="text-sm font-semibold text-promo">{m.checkout.noShipping}</p>
          ) : (
            <div className="space-y-2">
              {rules.map((r) => (
                <label key={r._id} className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-3 ${effectiveRule === r._id ? "border-navy bg-soft" : "border-line"}`}>
                  <span className="flex items-center gap-3">
                    <input type="radio" name="rule" checked={effectiveRule === r._id} onChange={() => setRuleId(r._id)} className="size-4 accent-navy" />
                    <span><span className="font-semibold">{tr(r.name, locale)}</span>{r.etaDays && <span className="block text-xs text-muted">{r.etaDays}</span>}</span>
                  </span>
                  <span className="font-bold">{data?.quote.freeShipping && r.method !== "pickup" ? formatMoney(0, locale) : formatMoney(r.rateCents, locale)}</span>
                </label>
              ))}
            </div>
          )}
        </fieldset>

        <fieldset className="rounded-2xl border border-line bg-white p-5 shadow-card">
          <legend className="px-1 font-display text-lg font-extrabold">{m.checkout.payment}</legend>
          {!cfg ? <div className="h-14 animate-pulse rounded-xl bg-soft" /> : noMethods ? (
            <div className="space-y-3">
              <p className="text-sm text-muted">{m.checkout.noMethods}</p>
              {data && <WhatsAppOrder lines={data.quote.lines} total={data.quote.totalCents} />}
            </div>
          ) : (
            <div className="space-y-2">
              {cfg.payments.card && (
                <label className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 ${method === "card" ? "border-navy bg-soft" : "border-line"}`}>
                  <input type="radio" name="pm" checked={method === "card"} onChange={() => setMethod("card")} className="size-4 accent-navy" />
                  <CreditCard className="size-6 text-navy" aria-hidden /><span className="font-semibold">{m.checkout.card}</span>
                  {cfg.payments.sandbox && <span className="ml-auto rounded bg-gold px-2 py-0.5 text-xs font-bold text-navy">{m.checkout.sandbox}</span>}
                </label>
              )}
              {cfg.payments.qr && (
                <label className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 ${method === "bank_qr" ? "border-navy bg-soft" : "border-line"}`}>
                  <input type="radio" name="pm" checked={method === "bank_qr"} onChange={() => setMethod("bank_qr")} className="size-4 accent-navy" />
                  <QrCode className="size-6 text-navy" aria-hidden /><span className="font-semibold">{m.checkout.qr}</span>
                </label>
              )}
            </div>
          )}
        </fieldset>
      </div>

      <aside className="h-fit space-y-4 rounded-2xl border border-line bg-white p-5 shadow-card lg:sticky lg:top-36">
        <h2 className="font-display text-lg font-extrabold">{m.checkout.summary}</h2>
        {!data ? <div className="h-40 animate-pulse rounded-xl bg-soft" /> : (
          <>
            <ul className="max-h-72 space-y-3 overflow-auto">
              {data.quote.lines.map((l) => (
                <li key={l.productId + l.variantSku} className="flex items-center gap-3">
                  <span className="relative size-14 shrink-0 overflow-hidden rounded-lg border border-line bg-soft">
                    <Image src={safeImage(l.image)} alt="" fill sizes="56px" className="object-contain p-0.5" />
                    <span className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-navy text-[10px] font-bold text-white">{l.qty}</span>
                  </span>
                  <span className="flex-1 text-sm">
                    <span className="line-clamp-2 font-medium">{l.name}</span>
                    {!l.available && <span className="text-xs font-bold text-promo">{m.cart.unavailable}</span>}
                  </span>
                  <span className="text-sm font-bold">{l.available ? formatMoney(l.lineCents, locale) : ""}</span>
                </li>
              ))}
            </ul>
            <FreeShippingBar q={data.quote} />
            {coupon && data.quote.couponError && <p className="text-sm font-semibold text-promo">{data.quote.couponError}</p>}
            <Totals q={data.quote} loading={loading} />
          </>
        )}
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} required className="mt-0.5 size-4 accent-navy" />
          <span>{m.checkout.terms} <Link href="/terms-and-conditions" target="_blank" className="font-semibold text-navy underline">↗</Link></span>
        </label>
        <Button type="submit" variant="red" loading={busy} disabled={!!noMethods || !method || !effectiveRule || !terms || !data || data.quote.lines.some((l) => !l.available)} className="h-12 w-full">
          {busy ? m.checkout.placing : m.checkout.placeOrder}
        </Button>
      </aside>
    </form>
  );
}

function WhatsAppOrder({ lines, total }: { lines: { name: string; qty: number; sku: string }[]; total: number }) {
  const { m, locale } = useT();
  const [num, setNum] = useState("");
  useEffect(() => { fetch("/api/site/contact").then((r) => r.json()).then((d) => setNum(d.whatsapp ?? "")).catch(() => {}); }, []);
  if (!num) return null;
  const text = (locale === "es" ? "Hola, quiero hacer este pedido:\n" : "Hello, I'd like to place this order:\n") + lines.map((l) => `• ${l.qty} x ${l.name} (SKU ${l.sku})`).join("\n") + `\nTotal: ${formatMoney(total, locale)}`;
  return <a href={whatsappLink(num, text)} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center rounded-lg bg-wa px-5 font-bold text-white">{m.product.orderWhatsapp}</a>;
}
