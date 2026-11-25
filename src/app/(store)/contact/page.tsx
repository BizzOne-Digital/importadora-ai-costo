import type { Metadata } from "next";
import { MapPin, Phone, Mail, Clock } from "lucide-react";
import { getT } from "@/lib/i18n";
import { tr, whatsappLink } from "@/lib/format";
import { getSettings } from "@/services/site";
import { PageHero } from "@/components/shared/PageHero";
import { ContactForm } from "@/components/forms/LeadForms";
import { WhatsAppIcon } from "@/components/shared/BrandIcons";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getT();
  return { title: m.nav.contact, alternates: { canonical: "/contact" } };
}

export default async function ContactPage() {
  const [{ m, locale }, s] = await Promise.all([getT(), getSettings()]);
  const map = `https://www.google.com/maps?q=${encodeURIComponent(s.contact.address)}&output=embed`;
  return (
    <>
      <PageHero title={m.nav.contact} crumbs={{ home: m.common.home }} />
      <div className="mx-auto grid max-w-[1200px] gap-8 px-3 py-10 sm:px-5 lg:grid-cols-[1fr_1.2fr]">
        <div className="space-y-4">
          <ul className="space-y-4 rounded-2xl border border-line bg-white p-6 shadow-card">
            <li className="flex gap-3"><MapPin className="size-5 shrink-0 text-navy" aria-hidden />{s.contact.address}</li>
            <li className="flex gap-3"><Phone className="size-5 shrink-0 text-navy" aria-hidden /><a href={`tel:${s.contact.phone}`} className="hover:underline">{s.contact.phone}</a></li>
            <li className="flex gap-3"><Mail className="size-5 shrink-0 text-navy" aria-hidden /><a href={`mailto:${s.contact.email}`} className="break-all hover:underline">{s.contact.email}</a></li>
            <li className="flex gap-3"><Clock className="size-5 shrink-0 text-navy" aria-hidden />{tr(s.hours, locale)}</li>
          </ul>
          {s.contact.whatsapp && (
            <a href={whatsappLink(s.contact.whatsapp, tr(s.contact.whatsappMessage, locale))} target="_blank" rel="noopener noreferrer" className="flex h-12 items-center justify-center gap-2 rounded-lg bg-wa font-bold text-white"><WhatsAppIcon className="size-5" />{m.home.ctaWhatsapp}</a>
          )}
          <iframe title="Mapa" src={s.contact.mapUrl || map} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="h-72 w-full rounded-2xl border border-line" />
        </div>
        <div className="rounded-2xl border border-line bg-white p-6 shadow-card">
          <h2 className="mb-4 font-display text-xl font-extrabold">{m.form.message}</h2>
          <ContactForm />
        </div>
      </div>
    </>
  );
}
