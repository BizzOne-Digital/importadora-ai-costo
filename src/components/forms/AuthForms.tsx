"use client";
import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { useT } from "@/components/providers/I18nProvider";
import { Button, Field, postJson } from "./fields";

/** Only allow same-site relative redirects after login. */
const safeNext = (n: string | null) => (n && n.startsWith("/") && !n.startsWith("//") ? n : "/account");

function useAuthSubmit() {
  const { m } = useT();
  const [busy, setBusy] = useState(false);
  async function run(fn: () => Promise<void>) {
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      toast.error((e as Error).message || m.form.error);
    } finally {
      setBusy(false);
    }
  }
  return { busy, run };
}

export function LoginForm({ next }: { next: string | null }) {
  const { m } = useT();
  const { busy, run } = useAuthSubmit();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const f = Object.fromEntries(new FormData(e.currentTarget));
        run(async () => {
          const r = await postJson<{ role: string }>("/api/auth/login", f);
          // full navigation so server components pick up the new session
          window.location.href = r.role !== "customer" && !next ? "/admin" : safeNext(next);
        });
      }}
      className="space-y-4"
    >
      <Field name="email" type="email" label={m.form.email} required autoComplete="email" />
      <Field name="password" type="password" label={m.form.password} required autoComplete="current-password" />
      <div className="text-right"><Link href="/forgot-password" className="text-sm font-semibold text-navy hover:underline">{m.auth.forgot}</Link></div>
      <Button loading={busy} className="w-full">{m.auth.login}</Button>
      <p className="text-center text-sm text-muted">{m.auth.noAccount} <Link href={`/register${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-bold text-navy hover:underline">{m.auth.register}</Link></p>
    </form>
  );
}

export function RegisterForm({ next }: { next: string | null }) {
  const { m } = useT();
  const { busy, run } = useAuthSubmit();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        if (fd.get("password") !== fd.get("confirm")) return toast.error(m.form.confirmPassword);
        run(async () => {
          await postJson("/api/auth/register", { name: fd.get("name"), email: fd.get("email"), phone: fd.get("phone") || "", password: fd.get("password"), marketingConsent: fd.get("consent") === "on" });
          window.location.href = safeNext(next);
        });
      }}
      className="space-y-4"
    >
      <Field name="name" label={m.form.name} required autoComplete="name" minLength={2} />
      <Field name="email" type="email" label={m.form.email} required autoComplete="email" />
      <Field name="phone" type="tel" label={`${m.form.phone} (${m.form.optional})`} autoComplete="tel" />
      <Field name="password" type="password" label={m.form.password} required minLength={8} hint={m.auth.passwordHint} autoComplete="new-password" />
      <Field name="confirm" type="password" label={m.form.confirmPassword} required minLength={8} autoComplete="new-password" />
      <label className="flex items-start gap-2 text-sm text-muted"><input name="consent" type="checkbox" className="mt-0.5 size-4 accent-navy" />{m.form.consent}</label>
      <Button loading={busy} className="w-full">{m.auth.register}</Button>
      <p className="text-center text-sm text-muted">{m.auth.haveAccount} <Link href="/login" className="font-bold text-navy hover:underline">{m.auth.login}</Link></p>
    </form>
  );
}

export function ForgotForm({ token }: { token: string | null }) {
  const { m } = useT();
  const { busy, run } = useAuthSubmit();
  const [done, setDone] = useState(false);
  if (done) return <p role="status" className="rounded-lg bg-wa/10 p-4 font-semibold text-wa">{token ? m.auth.resetDone : m.auth.resetSent}{token && <> <Link href="/login" className="underline">{m.auth.login}</Link></>}</p>;
  return token ? (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        if (fd.get("password") !== fd.get("confirm")) return toast.error(m.form.confirmPassword);
        run(async () => { await postJson("/api/auth/reset", { token, password: fd.get("password") }); setDone(true); });
      }}
      className="space-y-4"
    >
      <Field name="password" type="password" label={m.auth.newPassword} required minLength={8} hint={m.auth.passwordHint} autoComplete="new-password" />
      <Field name="confirm" type="password" label={m.form.confirmPassword} required minLength={8} autoComplete="new-password" />
      <Button loading={busy} className="w-full">{m.auth.reset}</Button>
    </form>
  ) : (
    <form onSubmit={(e) => { e.preventDefault(); const email = new FormData(e.currentTarget).get("email"); run(async () => { await postJson("/api/auth/forgot", { email }); setDone(true); }); }} className="space-y-4">
      <Field name="email" type="email" label={m.form.email} required autoComplete="email" />
      <Button loading={busy} className="w-full">{m.form.send}</Button>
    </form>
  );
}

export function LogoutButton({ className = "" }: { className?: string }) {
  const { m } = useT();
  return (
    <button type="button" className={className} onClick={async () => { await postJson("/api/auth/logout", {}); window.location.href = "/"; }}>
      {m.auth.logout}
    </button>
  );
}
