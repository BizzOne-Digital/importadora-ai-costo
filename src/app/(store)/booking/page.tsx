import type { Metadata } from "next";
import { cachedQuery, dbRead } from "@/lib/cache";
import { getT } from "@/lib/i18n";
import { tr } from "@/lib/format";
import { BookingType } from "@/models/content";
import { TAGS } from "@/config/site";
import { PageHero } from "@/components/shared/PageHero";
import { BookingForm } from "@/components/forms/BookingForm";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getT();
  return { title: m.booking.title, description: m.booking.subtitle, alternates: { canonical: "/booking" } };
}

const getTypes = cachedQuery(
  () => dbRead(() => BookingType.find({ active: true }).select("name description durationMin").lean(), [] as never[]),
  ["booking-types-v1"],
  { tags: [TAGS.content], revalidate: 86400 },
);

export default async function BookingPage() {
  const [{ m, locale }, types] = await Promise.all([getT(), getTypes()]);
  return (
    <>
      <PageHero title={m.booking.title} subtitle={m.booking.subtitle} crumbs={{ home: m.common.home }} />
      <div className="mx-auto max-w-[900px] px-3 py-10 sm:px-5">
        <p className="mb-4 text-sm font-semibold text-navy">{m.booking.hours}</p>
        {types.length === 0 ? (
          <p className="rounded-2xl bg-soft p-10 text-center text-muted">{m.common.comingSoon}</p>
        ) : (
          <BookingForm types={types.map((t: { _id: string; name: { es: string; en?: string }; description: { es: string; en?: string }; durationMin: number }) => ({ id: t._id, name: tr(t.name, locale), description: tr(t.description, locale), duration: t.durationMin }))} />
        )}
      </div>
    </>
  );
}
