"use client";
import { useState } from "react";
import { toast } from "sonner";

const DAYS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
type Av = { weekdays: number[]; open: string; close: string; blockedDates: string[]; capacityPerSlot: number };

export function AvailabilityForm({ initial }: { initial: Av }) {
  const [av, setAv] = useState(initial);
  const [busy, setBusy] = useState(false);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          const r = await fetch("/api/admin/ops", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ op: "availability.save", ...av }) });
          if (!r.ok) throw new Error((await r.json()).error);
          toast.success("Disponibilidad guardada");
        } catch (err) {
          toast.error((err as Error).message);
        } finally {
          setBusy(false);
        }
      }}
      className="space-y-4 rounded-2xl border border-line bg-white p-5 shadow-card"
    >
      <h2 className="font-bold">Disponibilidad (hora de Ecuador)</h2>
      <div className="flex flex-wrap gap-2">
        {DAYS.map((d, i) => (
          <label key={d} className={`cursor-pointer rounded-lg border px-3 py-1.5 text-sm font-semibold ${av.weekdays.includes(i) ? "border-navy bg-navy text-white" : "border-line"}`}>
            <input type="checkbox" className="sr-only" checked={av.weekdays.includes(i)} onChange={() => setAv((a) => ({ ...a, weekdays: a.weekdays.includes(i) ? a.weekdays.filter((x) => x !== i) : [...a.weekdays, i].sort() }))} />{d}
          </label>
        ))}
      </div>
      <div className="flex flex-wrap gap-3 text-sm">
        <label>Apertura <input type="time" value={av.open} onChange={(e) => setAv({ ...av, open: e.target.value })} className="ml-1 h-9 rounded-lg border border-line px-2" /></label>
        <label>Cierre <input type="time" value={av.close} onChange={(e) => setAv({ ...av, close: e.target.value })} className="ml-1 h-9 rounded-lg border border-line px-2" /></label>
        <label>Citas simultáneas <input type="number" min={1} max={20} value={av.capacityPerSlot} onChange={(e) => setAv({ ...av, capacityPerSlot: Number(e.target.value) || 1 })} className="ml-1 h-9 w-20 rounded-lg border border-line px-2" /></label>
      </div>
      <label className="block text-sm">Fechas bloqueadas (YYYY-MM-DD, separadas por comas)
        <textarea defaultValue={av.blockedDates.join(", ")} onBlur={(e) => setAv({ ...av, blockedDates: e.target.value.split(",").map((s) => s.trim()).filter((s) => /^\d{4}-\d{2}-\d{2}$/.test(s)) })} className="mt-1 h-20 w-full rounded-lg border border-line p-2" />
      </label>
      <button disabled={busy} className="h-10 rounded-lg bg-navy px-5 text-sm font-bold text-white disabled:opacity-50">Guardar</button>
    </form>
  );
}
