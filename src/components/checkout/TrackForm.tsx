"use client";
import { useState } from "react";
import { useT } from "@/components/providers/I18nProvider";
import { Button, Field } from "@/components/forms/fields";
import { OrderStatusView } from "./OrderStatusView";

export function TrackForm({ initialRef, token }: { initialRef: string; token?: string }) {
  const { m } = useT();
  const [q, setQ] = useState<{ ref: string; email?: string; token?: string } | null>(initialRef && token ? { ref: initialRef, token } : null);
  const [n, setN] = useState(0);
  return (
    <div className="mt-6 space-y-6">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          setQ({ ref: String(f.get("ref")).trim().toUpperCase(), email: String(f.get("email")).trim().toLowerCase() });
          setN((x) => x + 1);
        }}
        className="grid gap-3 rounded-2xl border border-line bg-white p-5 shadow-card sm:grid-cols-[1fr_1fr_auto] sm:items-end"
      >
        <Field name="ref" label={m.order.reference} required defaultValue={initialRef} placeholder="IAC-20260101-XXXXX" />
        <Field name="email" type="email" label={m.form.email} required />
        <Button>{m.order.track}</Button>
      </form>
      {q && <OrderStatusView key={n} reference={q.ref} email={q.email} token={q.token} />}
    </div>
  );
}
