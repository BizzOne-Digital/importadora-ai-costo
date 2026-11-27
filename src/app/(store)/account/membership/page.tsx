import Link from "next/link";
import { getSessionUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { formatMoney, tr } from "@/lib/format";
import { getMyMembership } from "@/services/account";
import { getMembershipPlan } from "@/services/site";
import { MembershipActions } from "@/components/forms/MembershipActions";
import { VipSubscribe } from "@/components/forms/VipSubscribe";
import { vipTerms } from "@/lib/vip";

export default async function MyMembershipPage() {
  const user = (await getSessionUser())!;
  const [{ m, locale }, mem, plan] = await Promise.all([getT(), getMyMembership(user.id), getMembershipPlan()]);
  const st = m.order.status as Record<string, string>;
  const date = (d?: string) => (d ? new Date(d).toLocaleDateString(locale === "es" ? "es-EC" : "en-US") : "—");
  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-extrabold">{m.account.membership}</h1>
      <section className="rounded-2xl border border-line bg-white p-6 shadow-card">
        {mem ? (
          <dl className="grid gap-3 sm:grid-cols-3">
            <div><dt className="text-xs text-muted">{m.vip.status}</dt><dd className="font-bold text-navy">{st[mem.status] ?? mem.status}{mem.cancelledAt && mem.status === "active" ? ` (${m.vip.cancel.toLowerCase()})` : ""}</dd></div>
            <div><dt className="text-xs text-muted">Plan</dt><dd className="font-bold">{tr(mem.plan?.name, locale) || "VIP"} — {formatMoney(mem.plan?.priceCents, locale)}</dd></div>
            <div><dt className="text-xs text-muted">{m.vip.expires}</dt><dd className="font-bold">{date(mem.expiresAt)}</dd></div>
          </dl>
        ) : (
          <p className="text-muted">{plan?.active ? m.vip.subtitle : m.vip.pending}</p>
        )}
        <p className="mt-4 text-sm text-muted">{m.vip.manualNote}</p>
        <div className="mt-4 flex gap-3">
          {(!mem || ["cancelled", "expired"].includes(mem.status)) && plan?.active && <VipSubscribe active signedIn terms={vipTerms(plan, locale)} />}
          {mem && ["pending", "active"].includes(mem.status) && !mem.cancelledAt && <MembershipActions mode="cancel" />}
          <Link href="/membership" className="inline-flex h-11 items-center rounded-lg border border-line px-5 font-bold">{m.common.viewMore}</Link>
        </div>
      </section>
    </div>
  );
}
