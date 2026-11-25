"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

/** Small button that POSTs an admin operation then refreshes server data. */
export function OpButton({ body, children, confirmMsg, className = "", variant = "soft" }: { body: Record<string, unknown>; children: React.ReactNode; confirmMsg?: string; className?: string; variant?: "soft" | "green" | "red" | "navy" }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const v = { soft: "bg-soft hover:bg-gold/30", green: "bg-wa text-white", red: "border border-promo text-promo", navy: "bg-navy text-white" }[variant];
  return (
    <button
      type="button"
      disabled={busy}
      className={`rounded-lg px-2.5 py-1.5 text-xs font-bold disabled:opacity-50 ${v} ${className}`}
      onClick={async () => {
        if (confirmMsg && !confirm(confirmMsg)) return;
        setBusy(true);
        try {
          const r = await fetch("/api/admin/ops", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
          const d = await r.json();
          if (!r.ok) throw new Error(d.error);
          toast.success("Listo");
          router.refresh();
        } catch (e) {
          toast.error((e as Error).message || "Error");
        } finally {
          setBusy(false);
        }
      }}
    >
      {children}
    </button>
  );
}
