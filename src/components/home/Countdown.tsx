"use client";
import { useEffect, useState } from "react";
import { useT } from "@/components/providers/I18nProvider";

/** Real countdown to a server-provided campaign end date. Shows "ended" instead of looping. */
export function Countdown({ endsAt, compact }: { endsAt: string; compact?: boolean }) {
  const { m } = useT();
  const end = new Date(endsAt).getTime();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);
    return () => { clearTimeout(first); clearInterval(id); };
  }, []);
  const left = now == null ? null : Math.max(0, end - now);
  if (left === 0) return <p className="font-bold text-white">{m.home.flashEnded}</p>;
  const parts = left == null
    ? ["--", "--", "--", "--"]
    : [Math.floor(left / 864e5), Math.floor(left / 36e5) % 24, Math.floor(left / 6e4) % 60, Math.floor(left / 1e3) % 60].map((v) => String(v).padStart(2, "0"));
  const labels = [m.home.days, m.home.hours, m.home.min, m.home.sec];
  return (
    <div className="flex gap-1.5" role="timer" aria-live="off">
      {parts.map((v, k) => (
        <div key={k} className={`grid place-items-center rounded-md bg-white text-ink shadow-sm ${compact ? "w-10 py-1" : "w-12 py-1.5"}`}>
          <span className="font-display text-lg font-extrabold leading-none tabular-nums">{v}</span>
          <span className="text-[9px] font-semibold text-muted">{labels[k]}</span>
        </div>
      ))}
    </div>
  );
}
