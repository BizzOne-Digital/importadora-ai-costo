"use client";
import { usePathname } from "next/navigation";
import { useT } from "@/components/providers/I18nProvider";
import { WhatsAppIcon } from "@/components/shared/BrandIcons";
import { whatsappLink } from "@/lib/format";

/** Floating click-to-chat button. Hidden until a WhatsApp number is configured. Lifted above mobile bottom bars. */
export function WhatsAppFloat({ number, message }: { number: string; message: string }) {
  const { m } = useT();
  const path = usePathname();
  if (!number || path.startsWith("/checkout") || path.startsWith("/products/")) return null; // product pages render their own contextual CTA
  return (
    <a
      href={whatsappLink(number, message)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={m.common.whatsappTooltip}
      className="group fixed bottom-5 right-4 z-30 grid size-14 place-items-center rounded-full bg-wa text-white shadow-lift animate-pulse-ring transition hover:scale-105 sm:bottom-6 sm:right-6 sm:size-16"
    >
      <WhatsAppIcon className="size-8 sm:size-9" />
      <span className="pointer-events-none absolute right-full mr-3 hidden whitespace-nowrap rounded-lg bg-navy px-3 py-2 text-sm font-semibold opacity-0 shadow-card transition group-hover:opacity-100 sm:block">
        {m.common.whatsappTooltip}
      </span>
    </a>
  );
}
