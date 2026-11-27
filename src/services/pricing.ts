import "server-only";
import { Product } from "@/models/catalog";
import { Coupon, CouponRedemption, FlashSale, Membership, MembershipPlan, Order, ShippingRule } from "@/models/commerce";
import { Subscriber } from "@/models/content";
import { getSettings } from "./site";
import { tr, type Locale } from "@/lib/format";

/**
 * Single source of truth for prices. The cart page, checkout and order creation
 * all call `quote()`; client-sent prices/totals are never trusted.
 */
export type Line = { productId: string; variantSku: string; qty: number };
export type QuotedLine = Line & {
  sku: string; name: string; slug: string; image: string; unitCents: number | null; lineCents: number;
  available: boolean; stock: number; weightLb?: number | null; reason?: "unavailable" | "no_price" | "out_of_stock" | "qty_reduced"; flash?: boolean;
};
export type Quote = {
  lines: QuotedLine[];
  subtotalCents: number;
  discounts: { code: string; label: string; amountCents: number; kind: "coupon" | "welcome_1" | "welcome_2"; couponId?: string }[];
  discountCents: number;
  shippingCents: number | null;
  freeShipping: boolean;
  freeShippingRemainingCents: number | null;
  taxCents: number;
  totalCents: number;
  couponError?: string;
  isVip: boolean;
  /** VIP free-shipping eligibility (only meaningful for VIP members). */
  vipShipping: { eligible: boolean; reason?: "min_order" | "weight" | "weight_unknown"; minOrderCents: number; maxWeightLb: number; weightLb: number | null };
};

export async function quote(opts: {
  lines: Line[];
  locale: Locale;
  email?: string;
  userId?: string | null;
  couponCode?: string;
  shippingRuleId?: string;
  province?: string;
  city?: string;
}): Promise<Quote> {
  const { locale } = opts;
  const settings = await getSettings();
  const ids = [...new Set(opts.lines.map((l) => l.productId))];
  const now = new Date();
  const [products, flash] = await Promise.all([
    Product.find({ _id: { $in: ids }, status: "published" }).select("slug sku name images priceCents stock inquiryOnly variants wholesaleTiers category weightLb").lean(),
    FlashSale.findOne({ active: true, startsAt: { $lte: now }, endsAt: { $gt: now } }).select("items").lean(),
  ]);
  const byId = new Map(products.map((p) => [String(p._id), p]));
  const flashPrice = new Map((flash?.items ?? []).map((i: { product: unknown; salePriceCents: number }) => [String(i.product), i.salePriceCents]));

  const lines: QuotedLine[] = opts.lines.map((l) => {
    const p = byId.get(l.productId);
    const base = { ...l, sku: "", name: "", slug: "", image: "", unitCents: null, lineCents: 0, available: false, stock: 0 } as QuotedLine;
    if (!p) return { ...base, reason: "unavailable" };
    const v = l.variantSku ? p.variants?.find((x: { sku: string }) => x.sku === l.variantSku) : null;
    if (l.variantSku && !v) return { ...base, name: tr(p.name, locale), slug: p.slug, reason: "unavailable" };
    if (!l.variantSku && p.variants?.length) return { ...base, name: tr(p.name, locale), slug: p.slug, reason: "unavailable" };
    const stock = v ? v.stock : p.stock;
    let unit = v?.priceCents ?? p.priceCents;
    const info = {
      ...l, sku: v?.sku ?? p.sku, slug: p.slug, image: v?.image || p.images?.[0] || "", stock,
      name: tr(p.name, locale) + (v ? ` — ${tr(v.name, locale) || v.size || v.color}` : ""),
    };
    if (p.inquiryOnly || unit == null) return { ...base, ...info, reason: "no_price" };
    if (stock <= 0) return { ...base, ...info, reason: "out_of_stock" };
    let isFlash = false;
    const fp = flashPrice.get(String(p._id));
    if (fp != null && fp < unit) { unit = fp; isFlash = true; }
    for (const t of [...(p.wholesaleTiers ?? [])].sort((a, b) => a.minQty - b.minQty)) if (l.qty >= t.minQty && t.priceCents < unit) unit = t.priceCents;
    const qty = Math.min(l.qty, stock);
    const w = (v?.weightLb ?? null) || p.weightLb || 0;
    return { ...info, qty, unitCents: unit, lineCents: unit * qty, available: true, flash: isFlash, weightLb: w ? w * qty : null, ...(qty < l.qty ? { reason: "qty_reduced" as const } : {}) };
  });

  const ok = lines.filter((l) => l.available);
  const subtotal = ok.reduce((a, l) => a + l.lineCents, 0);

  // VIP status (server-side)
  const isVip = opts.userId ? !!(await Membership.exists({ user: opts.userId, status: "active", expiresAt: { $gt: now } })) : false;

  // ---- discounts ----
  const discounts: Quote["discounts"] = [];
  let couponError: string | undefined;
  let freeShipCoupon = false;
  const email = opts.email?.toLowerCase();

  // Welcome offer: subscriber's 1st and 2nd completed purchases.
  if (email && settings.welcomePopup.enabled && subtotal > 0) {
    const sub = await Subscriber.exists({ email, consent: true, active: true });
    if (sub) {
      const used = await CouponRedemption.find({ email, kind: { $in: ["welcome_1", "welcome_2"] }, status: { $in: ["reserved", "confirmed"] } }).select("kind").lean();
      const kinds = new Set(used.map((u) => u.kind));
      const paidOrders = await Order.countDocuments({ "customer.email": email, paymentStatus: "paid" });
      const kind = !kinds.has("welcome_1") && paidOrders === 0 ? "welcome_1" : !kinds.has("welcome_2") && paidOrders <= 1 && kinds.has("welcome_1") ? "welcome_2" : null;
      if (kind) {
        const pct = kind === "welcome_1" ? settings.welcomePopup.firstPercent : settings.welcomePopup.secondPercent;
        discounts.push({
          kind, code: kind.toUpperCase(), amountCents: Math.round((subtotal * pct) / 100),
          label: locale === "es" ? `Bienvenida ${pct}% (${kind === "welcome_1" ? "1ra" : "2da"} compra)` : `Welcome ${pct}% (${kind === "welcome_1" ? "1st" : "2nd"} purchase)`,
        });
      }
    }
  }

  if (opts.couponCode) {
    const c = await Coupon.findOne({ code: opts.couponCode.toUpperCase().trim(), active: true }).lean();
    const err = (es: string, en: string) => (couponError = locale === "es" ? es : en);
    if (!c) err("Código no válido", "Invalid code");
    else if ((c.startsAt && c.startsAt > now) || (c.endsAt && c.endsAt < now)) err("El código no está vigente", "Code is not active");
    else if (c.usageLimit && c.usedCount >= c.usageLimit) err("El código alcanzó su límite de uso", "Code usage limit reached");
    else if (c.minOrderCents && subtotal < c.minOrderCents) err("No alcanzas el monto mínimo para este código", "Minimum order not reached");
    else if (c.requiresAccount && !opts.userId) err("Inicia sesión para usar este código", "Sign in to use this code");
    else if (c.scope === "vip" && !isVip) err("Código exclusivo para miembros VIP", "VIP members only");
    else if (!c.stackable && discounts.length) err("Este código no se combina con otros descuentos", "This code cannot be combined");
    else {
      const usedByMe = email ? await CouponRedemption.countDocuments({ coupon: c._id, email, status: { $in: ["reserved", "confirmed"] } }) : 0;
      if (c.perCustomerLimit && usedByMe >= c.perCustomerLimit) err("Ya usaste este código", "You already used this code");
      else {
        const pids = new Set((c.products ?? []).map(String));
        const cids = new Set((c.categories ?? []).map(String));
        const eligible = ok.filter((l) => {
          if (c.scope === "products") return pids.has(l.productId);
          if (c.scope === "categories") return cids.has(String(byId.get(l.productId)?.category));
          return true;
        });
        const base = eligible.reduce((a, l) => a + l.lineCents, 0);
        if (c.type === "free_shipping") freeShipCoupon = true;
        let amt = c.type === "percent" ? Math.round((base * c.value) / 100) : c.type === "fixed" ? Math.min(c.value, base) : 0;
        if (c.maxDiscountCents) amt = Math.min(amt, c.maxDiscountCents);
        if (base === 0 && c.type !== "free_shipping") err("El código no aplica a estos productos", "Code does not apply to these items");
        else discounts.push({ kind: "coupon", code: c.code, couponId: String(c._id), amountCents: amt, label: tr(c.label, locale) || c.code });
      }
    }
  }
  const discountCents = Math.min(subtotal, discounts.reduce((a, d) => a + d.amountCents, 0));
  const afterDiscount = subtotal - discountCents;

  // ---- shipping ----
  const threshold = settings.shipping.freeThresholdCents;
  const thresholdReached = threshold > 0 && afterDiscount >= threshold;
  // VIP free shipping: each order must be over plan.minOrderCents and weigh at most plan.maxWeightLb.
  const plan = isVip ? await MembershipPlan.findOne({ slug: "vip" }).select("minOrderCents maxWeightLb freeShipping").lean() : null;
  const minOrderCents = plan?.minOrderCents ?? 20000;
  const maxWeightLb = plan?.maxWeightLb ?? 10;
  const weightKnown = ok.length > 0 && ok.every((l) => l.weightLb != null);
  const totalWeight = weightKnown ? Math.round(ok.reduce((a, l) => a + (l.weightLb ?? 0), 0) * 100) / 100 : null;
  const vipReason = subtotal <= minOrderCents ? "min_order" : !weightKnown ? "weight_unknown" : totalWeight! > maxWeightLb ? "weight" : undefined;
  const vipEligible = isVip && settings.shipping.vipFreeShipping && (plan?.freeShipping ?? true) && !vipReason;
  const vipShipping = { eligible: vipEligible, reason: vipReason as Quote["vipShipping"]["reason"], minOrderCents, maxWeightLb, weightLb: totalWeight };
  const freeShipping = freeShipCoupon || thresholdReached || vipEligible;
  let shippingCents: number | null = null;
  if (opts.shippingRuleId) {
    const rule = await ShippingRule.findOne({ _id: opts.shippingRuleId, active: true }).lean();
    const matches = rule && (rule.province === "*" || rule.province === opts.province) && (!rule.cities?.length || rule.cities.includes(opts.city ?? ""));
    if (matches) shippingCents = freeShipping || rule.method === "pickup" ? 0 : rule.rateCents;
  }

  const taxCents = Math.round((afterDiscount * settings.shipping.taxPercent) / 100);
  return {
    lines, subtotalCents: subtotal, discounts, discountCents, shippingCents, freeShipping,
    freeShippingRemainingCents: threshold > 0 && !freeShipping ? Math.max(0, threshold - afterDiscount) : null,
    taxCents, totalCents: afterDiscount + (shippingCents ?? 0) + taxCents, couponError, isVip, vipShipping,
  };
}
