"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Trash2, Plus } from "lucide-react";
import { useT } from "@/components/providers/I18nProvider";
import { Button, Field, Select, postJson } from "./fields";
import { EC_PROVINCES } from "@/config/site";

type Profile = { name: string; email: string; phone?: string; whatsapp?: string; marketingConsent?: boolean };

export function ProfileForm({ p }: { p: Profile }) {
  const { m } = useT();
  const [busy, setBusy] = useState(false);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        setBusy(true);
        try {
          await postJson("/api/account", {
            name: f.get("name"), phone: f.get("phone"), whatsapp: f.get("whatsapp"), marketingConsent: f.get("consent") === "on",
            ...(f.get("newPassword") ? { currentPassword: f.get("currentPassword"), newPassword: f.get("newPassword") } : {}),
          }, "PATCH");
          toast.success(m.form.saved);
        } catch (err) {
          toast.error((err as Error).message || m.form.error);
        } finally {
          setBusy(false);
        }
      }}
      className="grid gap-4 rounded-2xl border border-line bg-white p-5 shadow-card sm:grid-cols-2"
    >
      <Field name="name" label={m.form.name} defaultValue={p.name} required minLength={2} />
      <Field name="email" label={m.form.email} defaultValue={p.email} disabled />
      <Field name="phone" label={m.form.phone} defaultValue={p.phone} type="tel" />
      <Field name="whatsapp" label={m.form.whatsapp} defaultValue={p.whatsapp} type="tel" />
      <label className="flex items-start gap-2 text-sm text-muted sm:col-span-2"><input name="consent" type="checkbox" defaultChecked={p.marketingConsent} className="mt-0.5 size-4 accent-navy" />{m.form.consent}</label>
      <Field name="currentPassword" type="password" label={m.form.password} autoComplete="current-password" />
      <Field name="newPassword" type="password" label={m.auth.newPassword} minLength={8} hint={m.auth.passwordHint} autoComplete="new-password" />
      <Button loading={busy} className="sm:w-fit">{m.form.save}</Button>
    </form>
  );
}

type Addr = { label?: string; fullName: string; phone: string; province: string; city: string; address: string; details?: string; postalCode?: string; isDefault?: boolean };

export function AddressBook({ initial }: { initial: Addr[] }) {
  const { m } = useT();
  const router = useRouter();
  const [list, setList] = useState<Addr[]>(initial);
  const [busy, setBusy] = useState(false);
  const empty: Addr = { label: "", fullName: "", phone: "", province: "", city: "", address: "", details: "", postalCode: "", isDefault: false };

  async function save(next: Addr[]) {
    setBusy(true);
    try {
      await postJson("/api/account", { addresses: next }, "PUT");
      setList(next);
      toast.success(m.form.saved);
      router.refresh();
    } catch (err) {
      toast.error((err as Error).message || m.form.error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      {list.map((a, i) => (
        <form
          key={i}
          onSubmit={(e) => {
            e.preventDefault();
            const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
            const next = list.map((x, k) => (k === i ? { ...f, isDefault: f.isDefault === "on" } as unknown as Addr : f.isDefault === "on" ? { ...x, isDefault: false } : x));
            save(next);
          }}
          className="grid gap-3 rounded-2xl border border-line bg-white p-5 shadow-card sm:grid-cols-2"
        >
          <Field name="fullName" label={m.form.name} defaultValue={a.fullName} required />
          <Field name="phone" label={m.form.phone} defaultValue={a.phone} required type="tel" />
          <Select name="province" label={m.form.province} defaultValue={a.province} required placeholder={m.checkout.selectProvince} options={EC_PROVINCES.map((p) => ({ value: p, label: p }))} />
          <Field name="city" label={m.form.city} defaultValue={a.city} required />
          <Field name="address" label={m.form.address} defaultValue={a.address} required className="sm:col-span-2" />
          <Field name="details" label={m.form.details} defaultValue={a.details} />
          <Field name="postalCode" label={m.form.postal} defaultValue={a.postalCode} />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isDefault" defaultChecked={a.isDefault} className="size-4 accent-navy" />{m.account.default}</label>
          <div className="flex gap-2 sm:justify-end">
            <Button type="button" variant="outline" onClick={() => save(list.filter((_, k) => k !== i))} disabled={busy}><Trash2 className="size-4" aria-hidden />{m.account.delete}</Button>
            <Button loading={busy}>{m.form.save}</Button>
          </div>
        </form>
      ))}
      {list.length < 10 && (
        <Button type="button" variant="gold" onClick={() => setList((l) => [...l, empty])}><Plus className="size-4" aria-hidden />{m.account.addAddress}</Button>
      )}
    </div>
  );
}
