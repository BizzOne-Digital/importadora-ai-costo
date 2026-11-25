import type { Metadata } from "next";
import Image from "next/image";
import { getT } from "@/lib/i18n";
import { tr } from "@/lib/format";
import { getTeam } from "@/services/site";
import { PageHero } from "@/components/shared/PageHero";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getT();
  return { title: m.nav.team, alternates: { canonical: "/team" } };
}

/** Only shows team members the admin has added and activated (no invented biographies). */
export default async function TeamPage() {
  const [{ m, locale }, team] = await Promise.all([getT(), getTeam()]);
  return (
    <>
      <PageHero title={m.nav.team} crumbs={{ home: m.common.home }} />
      <div className="mx-auto max-w-[1200px] px-3 py-10 sm:px-5">
        {team.length === 0 ? <p className="rounded-2xl bg-soft p-10 text-center text-muted">{m.common.comingSoon}</p> : (
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {team.map((t) => (
              <li key={String(t._id)} className="overflow-hidden rounded-2xl border border-line bg-white text-center shadow-card">
                <div className="relative aspect-square bg-soft">{t.photo && <Image src={t.photo} alt={t.name ?? ""} fill sizes="300px" className="object-cover" />}</div>
                <div className="p-5"><p className="font-display text-lg font-extrabold">{t.name}</p><p className="text-sm font-semibold text-navy">{tr(t.role, locale)}</p>{tr(t.bio, locale) && <p className="mt-2 text-sm text-muted">{tr(t.bio, locale)}</p>}</div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
