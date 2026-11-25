"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

export function StockAdjust({ productId, variantSku }: { productId: string; variantSku: string }) {
  const router = useRouter();
  const [delta, setDelta] = useState("");
  const [reason, setReason] = useState("restock");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="flex flex-wrap items-center gap-1.5"
      onSubmit={async (e) => {
        e.preventDefault();
        const n = Number(delta);
        if (!Number.isInteger(n) || n === 0) return toast.error("Ingresa un número entero (ej. 10 o -2)");
        setBusy(true);
        try {
          const r = await fetch("/api/admin/ops", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ op: "inventory.adjust", productId, variantSku, delta: n, reason, note }) });
          const d = await r.json();
          if (!r.ok) throw new Error(d.error);
          toast.success("Stock actualizado");
          setDelta(""); setNote("");
          router.refresh();
        } catch (err) {
          toast.error((err as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <input value={delta} onChange={(e) => setDelta(e.target.value)} type="number" placeholder="±" aria-label="Cantidad" className="h-8 w-20 rounded-md border border-line px-2" />
      <select value={reason} onChange={(e) => setReason(e.target.value)} aria-label="Motivo" className="h-8 rounded-md border border-line px-1 text-xs">
        <option value="restock">Reposición</option><option value="adjustment">Ajuste</option><option value="return">Devolución</option>
      </select>
      <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Nota" aria-label="Nota" className="h-8 w-28 rounded-md border border-line px-2" />
      <button disabled={busy} className="h-8 rounded-md bg-navy px-3 text-xs font-bold text-white disabled:opacity-50">OK</button>
    </form>
  );
}
