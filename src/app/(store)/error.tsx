"use client";
import { useT } from "@/components/providers/I18nProvider";

export default function StoreError({ reset }: { error: Error; reset: () => void }) {
  const { m } = useT();
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="font-display text-2xl font-extrabold">{m.form.error}</h1>
      <button type="button" onClick={reset} className="mt-6 rounded-lg bg-navy px-5 py-3 font-bold text-white">{m.common.back}</button>
    </div>
  );
}
