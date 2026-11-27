"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Crown, Check, X } from "lucide-react";
import { toast } from "sonner";
import { useT } from "@/components/providers/I18nProvider";
import { postJson } from "./fields";

/**
 * "Subscribe" button that first shows the VIP terms in a dialog.
 * Joining requires accepting the terms, being signed in and the plan being active.
 */
export function VipSubscribe({ active, signedIn, terms, className = "", label }: { active: boolean; signedIn: boolean; terms?: string[]; className?: string; label?: string }) {
  const { m } = useT();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const list = terms?.length ? terms : m.vip.terms;

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    box.current?.focus();
    document.body.style.overflow = "hidden";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("keydown", esc); document.body.style.overflow = ""; prev?.focus(); };
  }, [open]);

  async function join() {
    setBusy(true);
    try {
      await postJson("/api/membership", { action: "join", acceptTerms: true });
      toast.success(m.vip.joined);
      setOpen(false);
      router.refresh();
    } catch (e) {
      toast.error((e as Error).message || m.form.error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" onClick={() => { setAccepted(false); setOpen(true); }} className={`gold-gradient inline-flex items-center justify-center rounded-full px-5 py-2 text-sm font-extrabold text-navy shadow-sm transition hover:scale-105 ${className}`}>
        {label ?? m.vip.subscribe}
      </button>
      {open && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-navy-900/60 p-3" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
          <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="vip-terms-title" className="relative max-h-[92vh] w-full max-w-lg overflow-auto rounded-2xl bg-white text-ink shadow-lift outline-none animate-fade-up">
            <div className="navy-gradient flex items-center gap-3 px-6 py-5 text-white">
              <Crown className="size-8 text-gold" aria-hidden />
              <h2 id="vip-terms-title" className="font-display text-xl font-extrabold"><span className="gold-text">{m.vip.termsTitle}</span></h2>
              <button type="button" onClick={() => setOpen(false)} aria-label={m.common.close} className="ml-auto grid size-9 place-items-center rounded-full bg-white/10 hover:bg-white/20"><X className="size-5" /></button>
            </div>
            <div className="space-y-4 p-6">
              <p className="text-sm text-muted">{m.vip.termsIntro}</p>
              <ul className="space-y-2.5">
                {list.map((t) => (
                  <li key={t} className="flex gap-2.5 text-[15px]"><Check className="mt-0.5 size-5 shrink-0 text-wa" aria-hidden />{t}</li>
                ))}
              </ul>
              <Link href="/membership-policy" className="inline-block text-sm font-semibold text-navy underline">{m.footer.membershipPolicy}</Link>
              <label className="flex items-start gap-2 rounded-xl bg-soft p-3 text-sm font-semibold">
                <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} className="mt-0.5 size-4 accent-navy" />
                {m.vip.accept}
              </label>
              {!active ? (
                <p className="rounded-xl bg-cream p-3 text-center text-sm font-semibold text-navy">{m.vip.notAvailable}</p>
              ) : !signedIn ? (
                <Link href="/login?next=/membership" aria-disabled={!accepted} className="promo-gradient flex h-12 items-center justify-center rounded-lg font-bold text-white aria-disabled:pointer-events-none aria-disabled:opacity-50">{m.vip.loginToJoin}</Link>
              ) : (
                <button type="button" disabled={!accepted || busy} onClick={join} className="promo-gradient flex h-12 w-full items-center justify-center rounded-lg font-bold text-white disabled:opacity-50">{busy ? m.form.sending : m.vip.continue}</button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
