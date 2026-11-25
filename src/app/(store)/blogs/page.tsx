import type { Metadata } from "next";
import Link from "next/link";
import { getT } from "@/lib/i18n";
import { getBlogPosts } from "@/services/site";
import { PageHero } from "@/components/shared/PageHero";
import { BlogTeaser } from "@/components/home/HomeSections";

const PER = 12;

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getT();
  return { title: m.nav.blog, alternates: { canonical: "/blogs" } };
}

export default async function BlogsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const [{ m, locale }, sp] = await Promise.all([getT(), searchParams]);
  const page = Math.max(1, Number(sp.page) || 1);
  const posts = await getBlogPosts(PER + 1, (page - 1) * PER);
  const hasNext = posts.length > PER;
  return (
    <>
      <PageHero title={m.home.blogTitle} crumbs={{ home: m.common.home }} />
      <div className="mx-auto max-w-[1200px] px-3 py-10 sm:px-5">
        {posts.length === 0 ? <p className="rounded-2xl bg-soft p-10 text-center text-muted">{m.common.comingSoon}</p> : <BlogTeaser m={m} locale={locale} posts={posts.slice(0, PER) as never} />}
        <nav className="mt-8 flex justify-center gap-3" aria-label="Paginación">
          {page > 1 && <Link href={`/blogs?page=${page - 1}`} className="rounded-lg border border-line px-4 py-2 font-semibold">{m.catalog.prev}</Link>}
          {hasNext && <Link href={`/blogs?page=${page + 1}`} className="rounded-lg border border-line px-4 py-2 font-semibold">{m.catalog.next}</Link>}
        </nav>
      </div>
    </>
  );
}
