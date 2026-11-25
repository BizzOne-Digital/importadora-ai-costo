import type { Metadata } from "next";
import { getT } from "@/lib/i18n";
import { tr } from "@/lib/format";
import { getFaqs } from "@/services/site";
import { PageHero } from "@/components/shared/PageHero";
import { FaqList } from "@/components/shared/FaqList";
import { JsonLd } from "@/components/shared/JsonLd";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getT();
  return { title: m.nav.faq, alternates: { canonical: "/faq" } };
}

export default async function FaqPage() {
  const [{ m, locale }, faqs] = await Promise.all([getT(), getFaqs()]);
  return (
    <>
      <PageHero title={m.nav.faq} crumbs={{ home: m.common.home }} />
      {faqs.length > 0 && (
        <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map((f) => ({ "@type": "Question", name: tr(f.question, locale), acceptedAnswer: { "@type": "Answer", text: tr(f.answer, locale) } })) }} />
      )}
      <div className="mx-auto max-w-[900px] px-4 py-10">
        {faqs.length ? <FaqList faqs={faqs} locale={locale} /> : <p className="text-muted">{m.common.comingSoon}</p>}
      </div>
    </>
  );
}
