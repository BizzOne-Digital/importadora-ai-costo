import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Crown, Check, X } from "lucide-react";
import { getT } from "@/lib/i18n";
import { formatMoney, tr } from "@/lib/format";
import { IMG } from "@/config/images";
import { getMembershipPlan, getFaqs } from "@/services/site";
import { getSessionUser } from "@/lib/auth";
import { MembershipActions } from "@/components/forms/MembershipActions";
import { FaqList } from "@/components/shared/FaqList";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getT();
  return { title: m.vip.title, description: m.vip.subtitle, alternates: { canonical: "/membership" } };
}

export default async function MembershipPage() {
  const [{ m, locale }, plan, faqs, user] = await Promise.all([getT(), getMembershipPlan(), getFaqs("membership"), getSessionUser()]);
  const benefits = plan?.benefits?.length ? plan.benefits.map((b: { es: string; en?: string }) => tr(b, locale)) : m.home.vipBenefits;
  const rows = [
    [m.home.vipBenefits[0], false, true],
    [m.home.vipBenefits[1], false, true],
    [m.home.vipBenefits[2], false, true],
    [m.home.benefits.secure, true, true],
  ] as const;
  return (
    <>
      <section className="navy-gradient relative overflow-hidden text-white">
        <Image src={IMG.vip} alt="" fill sizes="100vw" className="object-cover opacity-15" priority />
        <div className="relative mx-auto max-w-[1200px] px-5 py-16 text-center">
          <Crown className="mx-auto size-14 text-gold" aria-hidden />
          <h1 className="mt-3 font-display text-4xl font-extrabold sm:text-5xl"><span className="gold-text">{m.vip.title}</span></h1>
          <p className="mx-auto mt-3 max-w-xl text-white/85">{m.vip.subtitle}</p>
          {plan && <p className="mt-6 font-display text-5xl font-extrabold">{formatMoney(plan.priceCents, locale)}<span className="text-xl font-semibold text-white/70">{m.home.vipPer.replace("!", "")}</span></p>}
          <div className="mt-6">
            {!plan?.active ? (
              <p className="inline-block rounded-full bg-white/10 px-5 py-2 font-semibold text-gold">{m.vip.pending}</p>
            ) : user ? (
              <MembershipActions mode="join" />
            ) : (
              <Link href="/login?next=/membership" className="gold-gradient inline-flex rounded-lg px-6 py-3 font-bold text-navy">{m.vip.join}</Link>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1000px] space-y-12 px-3 py-12 sm:px-5">
        <ul className="grid gap-4 sm:grid-cols-3">
          {benefits.map((b: string) => (
            <li key={b} className="rounded-2xl border border-line bg-white p-6 text-center shadow-card"><Check className="mx-auto size-8 text-gold" aria-hidden /><p className="mt-2 font-semibold">{b}</p></li>
          ))}
        </ul>

        <section>
          <h2 className="mb-4 font-display text-2xl font-extrabold">{m.vip.compare}</h2>
          <div className="overflow-x-auto rounded-2xl border border-line bg-white shadow-card">
            <table className="w-full text-sm">
              <thead className="bg-soft"><tr><th className="p-3 text-left" /><th className="p-3">{m.vip.standard}</th><th className="p-3 text-navy">{m.vip.vip}</th></tr></thead>
              <tbody className="divide-y divide-line">
                {rows.map(([label, a, b]) => (
                  <tr key={label}><td className="p-3">{label}</td>
                    <td className="p-3 text-center">{a ? <Check className="mx-auto size-5 text-wa" aria-label={m.common.yes} /> : <X className="mx-auto size-5 text-muted" aria-label={m.common.no} />}</td>
                    <td className="p-3 text-center">{b ? <Check className="mx-auto size-5 text-wa" aria-label={m.common.yes} /> : <X className="mx-auto size-5 text-muted" aria-label={m.common.no} />}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          {plan && tr(plan.freeShippingScope, locale) && <p className="mt-2 text-xs text-muted">* {tr(plan.freeShippingScope, locale)}</p>}
          <p className="mt-2 text-sm text-muted">{m.vip.manualNote} <Link href="/membership-policy" className="font-semibold text-navy underline">{m.footer.membershipPolicy}</Link></p>
        </section>

        {faqs.length > 0 && (
          <section>
            <h2 className="mb-4 font-display text-2xl font-extrabold">{m.vip.faq}</h2>
            <FaqList faqs={faqs} locale={locale} />
          </section>
        )}
      </div>
    </>
  );
}
