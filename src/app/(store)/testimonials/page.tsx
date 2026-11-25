import type { Metadata } from "next";
import { getT } from "@/lib/i18n";
import { tr } from "@/lib/format";
import { getTestimonials, getLatestReviews } from "@/services/site";
import { PageHero } from "@/components/shared/PageHero";
import { ReviewsBlock } from "@/components/home/HomeSections";
import { Stars } from "@/components/shared/Stars";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getT();
  return { title: m.nav.testimonials, alternates: { canonical: "/testimonials" } };
}

/** Admin-approved testimonials + approved product reviews only. No fabricated content. */
export default async function TestimonialsPage() {
  const [{ m, locale }, items, reviews] = await Promise.all([getT(), getTestimonials(), getLatestReviews(12)]);
  return (
    <>
      <PageHero title={m.nav.testimonials} crumbs={{ home: m.common.home }} />
      <div className="mx-auto max-w-[1200px] space-y-10 px-3 py-10 sm:px-5">
        {items.length > 0 && (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((t) => (
              <li key={String(t._id)} className="rounded-2xl border border-line bg-white p-6 shadow-card">
                {t.rating && <Stars value={t.rating} />}
                <p className="mt-3 text-ink/85">{tr(t.text, locale)}</p>
                <p className="mt-4 font-bold">{t.name}</p>
                {tr(t.role, locale) && <p className="text-sm text-muted">{tr(t.role, locale)}</p>}
              </li>
            ))}
          </ul>
        )}
        <ReviewsBlock m={m} locale={locale} reviews={reviews as never} />
      </div>
    </>
  );
}
