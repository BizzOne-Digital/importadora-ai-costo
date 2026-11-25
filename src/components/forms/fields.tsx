"use client";
import { forwardRef } from "react";

type InputProps = React.InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string; hint?: string };

export const Field = forwardRef<HTMLInputElement, InputProps>(function Field({ label, error, hint, id, className = "", ...rest }, ref) {
  const fid = id ?? rest.name;
  return (
    <div className={className}>
      <label htmlFor={fid} className="mb-1 block text-sm font-semibold text-ink">
        {label}{rest.required && <span className="text-promo" aria-hidden> *</span>}
      </label>
      <input
        ref={ref}
        id={fid}
        aria-invalid={!!error}
        aria-describedby={error ? `${fid}-err` : hint ? `${fid}-hint` : undefined}
        className={`h-11 w-full rounded-lg border bg-white px-3 text-[15px] outline-none transition focus:border-navy focus:ring-2 focus:ring-gold/50 ${error ? "border-promo" : "border-line"}`}
        {...rest}
      />
      {hint && !error && <p id={`${fid}-hint`} className="mt-1 text-xs text-muted">{hint}</p>}
      {error && <p id={`${fid}-err`} role="alert" className="mt-1 text-xs font-medium text-promo">{error}</p>}
    </div>
  );
});

type AreaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; error?: string };
export const TextArea = forwardRef<HTMLTextAreaElement, AreaProps>(function TextArea({ label, error, id, className = "", ...rest }, ref) {
  const fid = id ?? rest.name;
  return (
    <div className={className}>
      <label htmlFor={fid} className="mb-1 block text-sm font-semibold text-ink">{label}{rest.required && <span className="text-promo" aria-hidden> *</span>}</label>
      <textarea ref={ref} id={fid} aria-invalid={!!error} rows={4}
        className={`w-full rounded-lg border bg-white px-3 py-2.5 text-[15px] outline-none transition focus:border-navy focus:ring-2 focus:ring-gold/50 ${error ? "border-promo" : "border-line"}`} {...rest} />
      {error && <p role="alert" className="mt-1 text-xs font-medium text-promo">{error}</p>}
    </div>
  );
});

type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement> & { label: string; error?: string; options: { value: string; label: string }[]; placeholder?: string };
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select({ label, error, options, placeholder, id, className = "", ...rest }, ref) {
  const fid = id ?? rest.name;
  return (
    <div className={className}>
      <label htmlFor={fid} className="mb-1 block text-sm font-semibold text-ink">{label}{rest.required && <span className="text-promo" aria-hidden> *</span>}</label>
      <select ref={ref} id={fid} aria-invalid={!!error}
        className={`h-11 w-full rounded-lg border bg-white px-3 text-[15px] outline-none focus:border-navy focus:ring-2 focus:ring-gold/50 ${error ? "border-promo" : "border-line"}`} {...rest}>
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      {error && <p role="alert" className="mt-1 text-xs font-medium text-promo">{error}</p>}
    </div>
  );
});

export function Button({ variant = "navy", className = "", loading, children, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "navy" | "gold" | "red" | "green" | "outline"; loading?: boolean }) {
  const v = {
    navy: "bg-navy text-white hover:bg-navy-700",
    gold: "gold-gradient text-navy hover:brightness-105",
    red: "promo-gradient text-white hover:brightness-110",
    green: "bg-wa text-white hover:brightness-110",
    outline: "border border-line bg-white text-ink hover:bg-soft",
  }[variant];
  return (
    <button disabled={loading || rest.disabled} className={`inline-flex h-11 items-center justify-center gap-2 rounded-lg px-5 font-bold shadow-sm transition disabled:cursor-not-allowed disabled:opacity-60 ${v} ${className}`} {...rest}>
      {loading && <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />}
      {children}
    </button>
  );
}

/** POST JSON helper returning parsed body or throwing with server error message. */
export async function postJson<T = Record<string, unknown>>(url: string, body: unknown, method = "POST"): Promise<T> {
  const r = await fetch(url, { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(d.error || "Error"), { details: d.details, status: r.status });
  return d as T;
}
