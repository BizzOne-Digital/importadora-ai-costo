import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getT } from "@/lib/i18n";
import { tr } from "@/lib/format";
import { getBlogPost } from "@/services/site";
import { RichText } from "@/components/shared/RichText";
import { JsonLd } from "@/components/shared/JsonLd";
import { siteUrl } from "@/config/site";

type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const [{ slug }, { locale }] = await Promise.all([params, getT()]);
  const p = await getBlogPost(slug);
  if (!p) return {};
  return { title: tr(p.title, locale), description: tr(p.excerpt, locale), alternates: { canonical: `/blogs/${slug}` }, openGraph: { type: "article", images: p.cover ? [p.cover] : undefined } };
}

export default async function BlogPostPage({ params }: P) {
  const [{ slug }, { m, locale }] = await Promise.all([params, getT()]);
  const p = await getBlogPost(slug);
  if (!p) notFound();
  const title = tr(p.title, locale);
  return (
    <article className="mx-auto max-w-[820px] px-4 py-10">
      <JsonLd data={{ "@context": "https://schema.org", "@type": "BlogPosting", headline: title, datePublished: p.publishedAt, url: `${siteUrl()}/blogs/${slug}`, publisher: { "@type": "Organization", name: "Importadora Al Costo" } }} />
      <nav className="mb-3 text-sm text-muted"><Link href="/blogs" className="hover:underline">{m.nav.blog}</Link> / {title}</nav>
      <h1 className="font-display text-3xl font-extrabold leading-tight sm:text-4xl">{title}</h1>
      {p.publishedAt && <time className="mt-2 block text-sm text-muted" dateTime={p.publishedAt}>{new Date(p.publishedAt).toLocaleDateString(locale === "es" ? "es-EC" : "en-US", { dateStyle: "long" })}</time>}
      {p.cover && <div className="relative mt-6 aspect-[3/2] overflow-hidden rounded-2xl"><Image src={p.cover} alt="" fill priority sizes="820px" className="object-cover" /></div>}
      <RichText text={tr(p.body, locale)} className="mt-6" />
    </article>
  );
}
