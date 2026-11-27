import Image from "next/image";
import { Flame, Sparkles } from "lucide-react";
import { getT } from "@/lib/i18n";
import { tr, whatsappLink } from "@/lib/format";
import { IMG } from "@/config/images";
import { SITE_DEFAULTS } from "@/config/site";
import {
  getSettings, getCategoryTree, getBrands, getHeroSlides, getBanners, getBlogPosts, getLatestReviews, getMembershipPlan, getActiveFlashSale, getFaqs,
} from "@/services/site";
import { getBestSellers, getNewProducts } from "@/services/products";
import { HeroSlider, type Slide } from "@/components/home/HeroSlider";
import { BenefitsStrip, VipBanner, FlashBanner, CategoryGrid, PromoTrio, BrandCarousel, AboutSplit, ReviewsBlock, BlogTeaser, WholesalePoints } from "@/components/home/HomeSections";
import { ProductRail } from "@/components/products/ProductRail";
import { Section, Container } from "@/components/shared/Section";
import { NewsletterForm, WholesaleForm } from "@/components/forms/LeadForms";
import { WhatsAppIcon } from "@/components/shared/BrandIcons";
import { OrganizationJsonLd } from "@/components/shared/JsonLd";
import { getSessionUser } from "@/lib/auth";
import { vipTerms } from "@/lib/vip";
import { WhyUs, NailLines, ForWhom, HowToBuy, VisitStore, FaqTeaser, BestSellersEmpty } from "@/components/home/HomeExtras";

export const revalidate = 3600;

export default async function HomePage() {
  const [{ m, locale }, s, tree, brands, slidesDb, trioDb, posts, reviews, plan, flash, best, fresh, faqs, user] = await Promise.all([
    getT(), getSettings(), getCategoryTree(), getBrands(), getHeroSlides(), getBanners("home_trio"), getBlogPosts(3), getLatestReviews(6),
    getMembershipPlan(), getActiveFlashSale(), getBestSellers(6), getNewProducts(12), getFaqs(), getSessionUser(),
  ]);

  const wa = s.contact.whatsapp ? whatsappLink(s.contact.whatsapp, tr(s.contact.whatsappMessage, locale)) : "/contact";
  const brandCtas: Slide["ctas"] = [
    { label: m.home.ctaNails, href: "/categories/esmaltes-y-geles", variant: "navy" },
    { label: m.home.ctaCatalog, href: "/products", variant: "red" },
    { label: m.home.ctaWhatsapp, href: wa, variant: "green" },
  ];

  // Admin-managed slides; built-in defaults until the admin adds slides.
  const slides: Slide[] = slidesDb.length
    ? slidesDb.map((d) => ({
        id: String(d._id),
        kind: d.showLogo ? "brand" : "content",
        title: tr(d.title, locale),
        subtitle: tr(d.subtitle, locale),
        imageDesktop: d.imageDesktop,
        imageMobile: d.imageMobile || undefined,
        ctas: d.showLogo ? brandCtas : (d.ctas ?? []).map((c: { label: { es: string; en?: string }; href?: string; variant?: string }) => ({ label: tr(c.label, locale), href: c.href ?? "/products", variant: (c.variant ?? "yellow") as Slide["ctas"][number]["variant"] })),
      }))
    : [
        { id: "brand", kind: "brand", imageDesktop: IMG.heroDesktop, imageMobile: IMG.heroMobile, ctas: brandCtas },
        {
          id: "nails", kind: "content", imageDesktop: IMG.slideNails,
          title: locale === "es" ? "Todo para tus uñas, en un solo lugar" : "Everything for your nails, in one place",
          subtitle: locale === "es" ? "Esmaltes, geles, acrílicos, herramientas y equipos para profesionales." : "Polishes, gels, acrylics, tools and equipment for professionals.",
          ctas: [{ label: m.home.ctaNails, href: "/categories/esmaltes-y-geles", variant: "yellow" }],
        },
        {
          id: "beauty", kind: "content", imageDesktop: IMG.slideBeauty,
          title: locale === "es" ? "Belleza y cuidado personal al costo" : "Beauty and personal care at cost",
          subtitle: locale === "es" ? "Cabello, piel y maquillaje con precios reales." : "Hair, skin and makeup at real prices.",
          ctas: [{ label: m.home.ctaCatalog, href: "/products", variant: "yellow" }],
        },
        {
          id: "wholesale", kind: "content", imageDesktop: IMG.slideWholesale,
          title: m.home.wholesaleTitle, subtitle: m.home.wholesaleText,
          ctas: [{ label: m.home.wholesaleCta, href: "#mayoristas", variant: "yellow" }],
        },
      ];

  const trio = trioDb.length
    ? trioDb.map((b) => ({ title: tr(b.title, locale), subtitle: tr(b.subtitle, locale), cta: tr(b.cta, locale), href: b.href, image: b.image, tone: b.tone }))
    : [
        { title: locale === "es" ? "Insumos Profesionales para Uñas" : "Professional Nail Supplies", subtitle: locale === "es" ? "Geles, acrílicos, herramientas y más." : "Gels, acrylics, tools and more.", cta: m.common.viewMore, href: "/categories/esmaltes-y-geles", image: IMG.bannerNails, tone: "navy" },
        { title: locale === "es" ? "Belleza y Cuidado Personal" : "Beauty & Personal Care", subtitle: locale === "es" ? "Cabello, piel y maquillaje." : "Hair, skin and makeup.", cta: m.common.viewMore, href: "/categories/cuidado-de-la-piel", image: IMG.bannerBeauty, tone: "red" },
        { title: locale === "es" ? "Compra al Por Mayor y Ahorra" : "Buy Wholesale and Save", subtitle: locale === "es" ? "Precios especiales por volumen." : "Special volume pricing.", cta: m.home.wholesaleCta, href: "#mayoristas", image: IMG.bannerWholesale, tone: "cream" },
      ];

  const flashEnd = flash?.endsAt && new Date(flash.endsAt) > new Date() ? String(flash.endsAt) : null;

  return (
    <>
      <OrganizationJsonLd settings={s} />
      <HeroSlider slides={slides} logo={s.logo} />
      <BenefitsStrip m={m} locale={locale} card={s.payments.cardEnabled} qr={s.payments.qrEnabled} />

      <Container className={`mt-6 grid gap-4 ${flashEnd ? "lg:grid-cols-[2fr_1fr]" : ""}`}>
        <VipBanner m={m} locale={locale} priceCents={plan?.priceCents ?? 2500} active={!!plan?.active} signedIn={!!user} terms={vipTerms(plan, locale)} />
        {flashEnd && <FlashBanner m={m} locale={locale} endsAt={flashEnd} />}
      </Container>

      <Section title={m.home.bestSellers} icon={<Flame className="size-6 text-promo" aria-hidden />} href="/products?sort=popular" linkLabel={m.home.seeMore}>
        {best.length ? <ProductRail products={best} badge={m.product.bestSeller} /> : <BestSellersEmpty m={m} locale={locale} tree={tree} />}
      </Section>

      {tree.length > 0 && (
        <Section title={m.home.byCategory} href="/products" linkLabel={m.nav.allCategories}>
          <CategoryGrid m={m} locale={locale} cats={tree} />
        </Section>
      )}

      <Container className="py-4" ><div data-reveal><PromoTrio banners={trio} /></div></Container>

      <NailLines m={m} locale={locale} tree={tree} />

      <WhyUs m={m} locale={locale} />

      {fresh.length > 0 && (
        <Section title={m.home.newProducts} icon={<Sparkles className="size-6 text-gold" aria-hidden />} href="/products?sort=newest" linkLabel={m.home.seeMore}>
          <ProductRail products={fresh} badge={m.product.new} scroll />
        </Section>
      )}

      {brands.length > 0 && (
        <Section title={m.home.ourBrands} href="/brands" linkLabel={m.nav.allBrands}>
          <BrandCarousel brands={brands} />
        </Section>
      )}

      <ForWhom m={m} locale={locale} />

      <section id="mayoristas" className="navy-gradient relative my-8 scroll-mt-32 overflow-hidden">
        <Image src={IMG.wholesale} alt="" fill sizes="100vw" className="object-cover opacity-15" />
        <Container className="relative grid items-center gap-8 py-14 text-white lg:grid-cols-2">
          <div data-reveal>
            <p className="text-sm font-bold uppercase tracking-wider text-gold">{m.catalog.wholesale}</p>
            <h2 className="mt-2 font-display text-3xl font-extrabold leading-tight sm:text-4xl">{m.home.wholesaleTitle}</h2>
            <p className="mt-3 max-w-lg text-white/80">{m.home.wholesaleText}</p>
            <WholesalePoints m={m} />
            {s.contact.whatsapp && (
              <a href={whatsappLink(s.contact.whatsapp, locale === "es" ? "Hola, quisiera información sobre precios al por mayor." : "Hello, I would like wholesale pricing information.")}
                target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex items-center gap-2 rounded-full bg-wa px-6 py-3 font-bold text-white transition hover:brightness-110">
                <WhatsAppIcon className="size-5" />{m.home.ctaWhatsapp}
              </a>
            )}
          </div>
          <div data-reveal><WholesaleForm /></div>
        </Container>
      </section>

      <Container className="py-8"><div data-reveal><AboutSplit m={m} locale={locale} text={tr(SITE_DEFAULTS.about, locale)} /></div></Container>

      <HowToBuy m={m} locale={locale} />

      {reviews.length > 0 && (
        <Section title={m.home.reviewsTitle}>
          <ReviewsBlock m={m} locale={locale} reviews={reviews as never} />
        </Section>
      )}

      {posts.length > 0 && (
        <Section title={m.home.blogTitle} href="/blogs" linkLabel={m.home.blogCta}>
          <BlogTeaser m={m} locale={locale} posts={posts as never} />
        </Section>
      )}

      <VisitStore m={m} locale={locale} address={s.contact.address} hours={tr(s.hours, locale)} phone={s.contact.phone} whatsapp={s.contact.whatsapp} waMessage={tr(s.contact.whatsappMessage, locale)} />

      <FaqTeaser m={m} locale={locale} faqs={faqs as never} />

      <section className="promo-gradient mt-6">
        <Container className="flex flex-col items-center gap-6 py-12 text-center text-white lg:flex-row lg:justify-between lg:text-left">
          <div>
            <h2 className="font-display text-2xl font-extrabold sm:text-3xl">{m.home.newsletterTitle}</h2>
            <p className="mt-2 text-white/85">{m.home.newsletterText}</p>
          </div>
          <NewsletterForm />
        </Container>
      </section>
    </>
  );
}
