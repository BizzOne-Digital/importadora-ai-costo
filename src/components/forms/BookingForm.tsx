"use client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useT } from "@/components/providers/I18nProvider";
import { Button, Field, TextArea, postJson } from "./fields";

type T = { id: string; name: string; description: string; duration: number };

const todayEc = () => new Date(Date.now() - 5 * 3600e3).toISOString().slice(0, 10);

export function BookingForm({ types }: { types: T[] }) {
  const { m } = useT();
  const [type, setType] = useState(types[0]?.id ?? "");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [slots, setSlots] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!date || !type) return;
    const ctrl = new AbortController();
    fetch(`/api/booking?date=${date}&type=${type}`, { signal: ctrl.signal }).then((r) => r.json()).then((d) => setSlots(d.slots ?? [])).catch(() => {});
    return () => ctrl.abort();
  }, [date, type]);

  if (done) return <p role="status" className="rounded-2xl bg-wa/10 p-6 font-semibold text-wa">{m.booking.success}</p>;

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (!time) return toast.error(m.booking.time);
        const f = new FormData(e.currentTarget);
        setBusy(true);
        try {
          await postJson("/api/booking", { typeId: type, date, time, name: f.get("name"), email: f.get("email"), phone: f.get("phone"), whatsapp: f.get("whatsapp") || "", notes: f.get("notes") || "" });
          setDone(true);
        } catch (err) {
          toast.error((err as Error).message || m.form.error);
        } finally {
          setBusy(false);
        }
      }}
      className="space-y-6 rounded-2xl border border-line bg-white p-5 shadow-card sm:p-6"
    >
      <fieldset>
        <legend className="mb-2 font-bold">{m.booking.type}</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {types.map((t) => (
            <label key={t.id} className={`cursor-pointer rounded-xl border p-3 ${type === t.id ? "border-navy bg-soft" : "border-line"}`}>
              <input type="radio" name="type" className="sr-only" checked={type === t.id} onChange={() => { setType(t.id); setSlots(null); setTime(""); }} />
              <span className="block font-semibold">{t.name}</span>
              <span className="block text-xs text-muted">{t.description} · {t.duration} min</span>
            </label>
          ))}
        </div>
      </fieldset>
      <Field label={m.booking.date} type="date" name="date" required min={todayEc()} value={date} onChange={(e) => { setDate(e.target.value); setSlots(null); setTime(""); }} className="sm:w-60" />
      {date && (
        <fieldset>
          <legend className="mb-2 font-bold">{m.booking.time}</legend>
          {slots === null ? <div className="h-10 animate-pulse rounded-lg bg-soft" /> : slots.length === 0 ? <p className="text-sm text-muted">{m.booking.noSlots}</p> : (
            <div className="flex flex-wrap gap-2">
              {slots.map((s) => (
                <button key={s} type="button" onClick={() => setTime(s)} aria-pressed={time === s} className={`rounded-lg border px-3 py-2 text-sm font-semibold ${time === s ? "border-navy bg-navy text-white" : "border-line hover:border-navy"}`}>{s}</button>
              ))}
            </div>
          )}
        </fieldset>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field name="name" label={m.form.name} required autoComplete="name" />
        <Field name="email" type="email" label={m.form.email} required autoComplete="email" />
        <Field name="phone" type="tel" label={m.form.phone} required autoComplete="tel" />
        <Field name="whatsapp" type="tel" label={`${m.form.whatsapp} (${m.form.optional})`} />
        <TextArea name="notes" label={m.form.notes} className="sm:col-span-2" rows={3} />
      </div>
      <Button variant="red" loading={busy} disabled={!time}>{m.booking.book}</Button>
    </form>
  );
}
