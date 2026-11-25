import type { Metadata } from "next";
import { getT } from "@/lib/i18n";
import { tr } from "@/lib/format";
import { getPage } from "@/services/site";
import { PAGE_DEFAULTS } from "@/config/pages";
import { PageHero } from "./PageHero";
import { RichText } from "./RichText";

/** CMS page: admin-edited PageContent, falling back to bundled defaults. */
export async function cmsMetadata(slug: string): Promise<Metadata> {
  const [{ locale }, page] = await Promise.all([getT(), getPage(slug)]);
  const d = PAGE_DEFAULTS[slug];
  const title = tr(page?.seo?.title, locale) || tr(page?.title, locale) || (d ? d.title[locale] : slug);
  const description = tr(page?.seo?.description, locale) || undefined;
  return { title, description, alternates: { canonical: `/${slug}` } };
}

export async function CmsPage({ slug, children }: { slug: string; children?: React.ReactNode }) {
  const [{ locale, m }, page] = await Promise.all([getT(), getPage(slug)]);
  const d = PAGE_DEFAULTS[slug];
  const title = tr(page?.title, locale) || (d ? d.title[locale] : slug);
  const body = tr(page?.body, locale) || (d ? d.body[locale] : "");
  return (
    <>
      <PageHero title={title} image={page?.image || undefined} crumbs={{ home: m.common.home }} />
      <div className="mx-auto max-w-[900px] px-4 py-10 sm:px-5">
        {body ? <RichText text={body} /> : <p className="text-muted">{m.common.comingSoon}</p>}
        {children}
      </div>
    </>
  );
}
