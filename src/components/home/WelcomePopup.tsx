"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Gift, Mail, X } from "lucide-react";
import { toast } from "sonner";
import { useT } from "@/components/providers/I18nProvider";
import { WhatsAppIcon } from "@/components/shared/BrandIcons";

const KEY = "iac_welcome_v1"; // "dismissed" | "subscribed"
const DELAY_MS = 6000;
const SNOOZE_DAYS = 7;

function persist(v: string) {
  try { localStorage.setItem(KEY, JSON.stringify({ v, at: Date.now() })); } catch {}
}

export function WelcomePopup({ first, second }: { first: number; second: number }) {
  const { m, locale } = useT();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const dialog = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Never interrupt checkout/auth/admin flows; show at most once per snooze window.
    if (/^\/(checkout|cart|login|register|account|order-success)/.test(path)) return;
    let stored: { v: string; at: number } | null = null;
    try { stored = JSON.parse(localStorage.getItem(KEY) || "null"); } catch {}
    if (stored?.v === "subscribed") return;
    if (stored && Date.now() - stored.at < SNOOZE_DAYS * 864e5) return;
    const t = setTimeout(() => setOpen(true), DELAY_MS);
    return () => clearTimeout(t);
  }, [path]);

  const close = useCallback(() => { persist("dismissed"); setOpen(false); }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    dialog.current?.querySelector<HTMLElement>("input")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "Tab" && dialog.current) {
        const f = dialog.current.querySelectorAll<HTMLElement>("button, input, a");
        const firstEl = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === firstEl) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); firstEl.focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("keydown", onKey); prev?.focus(); };
  }, [open, close]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    if (!fd.get("consent")) { toast.error(m.form.consent); return; }
    setBusy(true);
    try {
      const r = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: fd.get("email"), whatsapp: fd.get("whatsapp") || "", consent: true, source: "popup", locale }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      persist("subscribed");
      toast.success(m.popup.success);
      setOpen(false);
    } catch {
      toast.error(m.form.error);
    } finally {
      setBusy(false);
    }
  }

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-navy-900/40 p-3 sm:items-center sm:bg-navy-900/50 lg:inset-auto lg:bottom-6 lg:left-6 lg:bg-transparent lg:p-0" onClick={(e) => e.target === e.currentTarget && close()}>
      <div ref={dialog} role="dialog" aria-modal="true" aria-labelledby="welcome-title" className="relative w-full max-w-[340px] rounded-2xl border border-line bg-white p-5 text-center shadow-lift animate-fade-up">
        <button type="button" onClick={close} aria-label={m.common.close} className="absolute right-3 top-3 grid size-8 place-items-center rounded-full text-ink hover:bg-soft">
          <X className="size-5" />
        </button>
        <Gift className="mx-auto size-11 text-promo" strokeWidth={1.8} aria-hidden />
        <h2 id="welcome-title" className="mt-2 font-display text-xl font-extrabold leading-tight text-ink">{m.popup.title}</h2>
        <p className="mt-1 text-[15px] font-semibold text-ink/80">{m.popup.sub}</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <div className="rounded-lg bg-promo px-2 py-2.5 text-white">
            <p className="font-display text-3xl font-extrabold leading-none">{first}%</p>
            <p className="text-sm font-bold">{m.popup.first}</p>
            <p className="text-[11px] opacity-90">{m.popup.firstNote}</p>
          </div>
          <div className="gold-gradient rounded-lg px-2 py-2.5 text-navy">
            <p className="font-display text-3xl font-extrabold leading-none">{second}%</p>
            <p className="text-sm font-bold">{m.popup.second}</p>
            <p className="text-[11px]">{m.popup.secondNote}</p>
          </div>
        </div>
        <form onSubmit={submit} className="mt-3 space-y-2 text-left">
          <label className="flex items-center gap-2 rounded-lg border border-line px-3 focus-within:border-navy">
            <Mail className="size-4 text-navy" aria-hidden />
            <span className="sr-only">{m.form.email}</span>
            <input name="email" type="email" required placeholder={m.form.emailPh} className="h-10 flex-1 bg-transparent text-sm outline-none" />
          </label>
          <label className="flex items-center gap-2 rounded-lg border border-line px-3 focus-within:border-navy">
            <WhatsAppIcon className="size-4 text-wa" />
            <span className="sr-only">{m.form.whatsapp}</span>
            <input name="whatsapp" type="tel" inputMode="tel" placeholder={m.form.whatsappPh} className="h-10 flex-1 bg-transparent text-sm outline-none" />
          </label>
          <label className="flex items-start gap-2 text-[11px] leading-snug text-muted">
            <input name="consent" type="checkbox" required className="mt-0.5 size-4 accent-navy" />
            {m.form.consent}
          </label>
          <button disabled={busy} className="promo-gradient h-11 w-full rounded-lg font-bold text-white shadow-card transition hover:brightness-110 disabled:opacity-60">
            {busy ? m.form.sending : m.popup.cta}
          </button>
        </form>
      </div>
    </div>
  );
}
