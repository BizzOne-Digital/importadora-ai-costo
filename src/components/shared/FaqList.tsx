import { ChevronDown } from "lucide-react";
import { tr, type Locale } from "@/lib/format";

type Faq = { _id: string; question: { es: string; en?: string }; answer: { es: string; en?: string } };

/** Accessible accordion using native <details>. */
export function FaqList({ faqs, locale }: { faqs: Faq[]; locale: Locale }) {
  return (
    <div className="divide-y divide-line rounded-2xl border border-line bg-white shadow-card">
      {faqs.map((f) => (
        <details key={f._id} className="group p-5">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold [&::-webkit-details-marker]:hidden">
            {tr(f.question, locale)}
            <ChevronDown className="size-5 shrink-0 text-navy transition group-open:rotate-180" aria-hidden />
          </summary>
          <p className="mt-3 whitespace-pre-line text-ink/80">{tr(f.answer, locale)}</p>
        </details>
      ))}
    </div>
  );
}
