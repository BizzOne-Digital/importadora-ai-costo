"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Mail } from "lucide-react";
import { useT } from "@/components/providers/I18nProvider";
import { Button, Field, TextArea, postJson } from "./fields";

function useSubmit(url: string, okMsg: string) {
  const { m } = useT();
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  async function submit(e: React.FormEvent<HTMLFormElement>, extra: Record<string, unknown> = {}) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    setBusy(true);
    setErrors({});
    try {
      await postJson(url, { ...data, ...extra });
      toast.success(okMsg);
      form.reset();
    } catch (err) {
      const d = (err as { details?: Record<string, string[]> }).details;
      if (d) setErrors(d);
      toast.error((err as { status?: number }).status === 429 ? (err as Error).message : m.form.error);
    } finally {
      setBusy(false);
    }
  }
  return { busy, errors, submit };
}

export function NewsletterForm() {
  const { m, locale } = useT();
  const { busy, submit } = useSubmit("/api/subscribe", m.form.subscribed);
  return (
    <form onSubmit={(e) => submit(e, { consent: true, source: "newsletter", locale })} className="w-full max-w-xl">
      <div className="flex flex-col gap-2 sm:flex-row">
        <label className="flex min-w-0 flex-1 items-center gap-2 rounded-lg bg-white px-3">
          <Mail className="size-5 text-navy" aria-hidden />
          <span className="sr-only">{m.form.email}</span>
          <input name="email" type="email" required placeholder={m.form.emailPh} className="h-12 min-w-0 flex-1 bg-transparent text-ink outline-none" />
        </label>
        <label className="sr-only" htmlFor="nl-wa">{m.form.whatsapp}</label>
        <input id="nl-wa" name="whatsapp" type="tel" placeholder={`${m.form.whatsappPh} (${m.form.optional})`} className="h-12 min-w-0 rounded-lg bg-white px-3 text-ink outline-none sm:w-48" />
        <Button variant="gold" loading={busy} className="h-12">{m.form.subscribe}</Button>
      </div>
      <label className="mt-2.5 flex items-start gap-2 text-xs text-white/80">
        <input type="checkbox" required className="mt-0.5 size-4 accent-gold" />
        {m.form.consent}
      </label>
    </form>
  );
}

export function WholesaleForm() {
  const { m } = useT();
  const { busy, errors, submit } = useSubmit("/api/wholesale", m.form.sent);
  return (
    <form onSubmit={(e) => submit(e)} className="grid gap-3 rounded-2xl bg-white p-5 text-ink shadow-lift sm:grid-cols-2 sm:p-6">
      <Field name="name" label={m.form.name} required error={errors.name?.[0]} autoComplete="name" />
      <Field name="business" label={m.form.business} error={errors.business?.[0]} />
      <Field name="email" type="email" label={m.form.email} required error={errors.email?.[0]} autoComplete="email" />
      <Field name="phone" type="tel" label={m.form.whatsapp} required error={errors.phone?.[0]} autoComplete="tel" />
      <Field name="city" label={m.form.city} error={errors.city?.[0]} className="sm:col-span-2" />
      <TextArea name="message" label={m.form.message} required error={errors.message?.[0]} className="sm:col-span-2" rows={3} />
      <Button variant="red" loading={busy} className="sm:col-span-2">{m.home.wholesaleCta}</Button>
    </form>
  );
}

export function ContactForm() {
  const { m } = useT();
  const { busy, errors, submit } = useSubmit("/api/contact", m.form.sent);
  return (
    <form onSubmit={(e) => submit(e)} className="grid gap-4 sm:grid-cols-2">
      <Field name="name" label={m.form.name} required error={errors.name?.[0]} autoComplete="name" />
      <Field name="email" type="email" label={m.form.email} required error={errors.email?.[0]} autoComplete="email" />
      <Field name="phone" type="tel" label={m.form.phone} error={errors.phone?.[0]} autoComplete="tel" />
      <Field name="subject" label={m.form.subject} error={errors.subject?.[0]} />
      <TextArea name="message" label={m.form.message} required error={errors.message?.[0]} className="sm:col-span-2" rows={5} />
      <Button loading={busy} className="sm:col-span-2 sm:w-fit">{m.form.send}</Button>
    </form>
  );
}
