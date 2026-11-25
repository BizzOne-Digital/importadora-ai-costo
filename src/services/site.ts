import "server-only";
import { cachedQuery as unstable_cache, dbRead, plain } from "@/lib/cache";
import { SITE_DEFAULTS, TAGS } from "@/config/site";
import { SiteSettings, HeroSlide, PromotionalBanner, PageContent, BlogPost, FAQ, Testimonial, TeamMember } from "@/models/content";
import { MembershipPlan, FlashSale, ShippingRule } from "@/models/commerce";
import { Category, Brand, Review } from "@/models/catalog";

export { plain };
const safe = dbRead;

const DAY = 86400;

const getSettingsDoc = unstable_cache(() => safe(() => SiteSettings.findOne({ key: "main" }).lean(), null), ["settings-doc-v2"], { tags: [TAGS.settings], revalidate: DAY });

export type Settings = Awaited<ReturnType<typeof getSettings>>;
/** Settings with defaults applied (defaults are computed outside the cache). */
export async function getSettings() {
  const s = await getSettingsDoc();
  const wa = s?.contact?.whatsapp || SITE_DEFAULTS.whatsapp;
  return {
    logo: s?.logo || "",
    contact: {
      email: s?.contact?.email || SITE_DEFAULTS.email,
      phone: s?.contact?.phone || SITE_DEFAULTS.phone,
      whatsapp: wa,
      whatsappMessage: s?.contact?.whatsappMessage?.es ? s.contact.whatsappMessage : { es: "Hola, quisiera información sobre sus productos.", en: "Hello, I would like information about your products." },
      address: s?.contact?.address || SITE_DEFAULTS.address,
      mapUrl: s?.contact?.mapUrl || "",
    },
    hours: s?.hours?.es ? s.hours : SITE_DEFAULTS.hours,
    social: {
      tiktok: s?.social?.tiktok ?? SITE_DEFAULTS.social.tiktok,
      instagram: s?.social?.instagram || "",
      facebook: s?.social?.facebook || "",
    },
    shipping: { freeThresholdCents: s?.shipping?.freeThresholdCents ?? 0, vipFreeShipping: s?.shipping?.vipFreeShipping ?? true, taxPercent: s?.shipping?.taxPercent ?? 0 },
    payments: {
      cardEnabled: Boolean(s?.payments?.cardEnabled && process.env.PAYMENT_PROVIDER && process.env.PAYMENT_API_KEY),
      qrEnabled: Boolean(s?.payments?.qrEnabled && s?.payments?.qr?.accountNumber),
      qr: s?.payments?.qr ?? null,
    },
    welcomePopup: { enabled: s?.welcomePopup?.enabled ?? true, firstPercent: s?.welcomePopup?.firstPercent ?? 5, secondPercent: s?.welcomePopup?.secondPercent ?? 10 },
    sections: (s?.sections ?? []) as { key: string; visible: boolean; order: number }[],
    seo: s?.seo ?? null,
  };
}

export const getCategoryTree = unstable_cache(
  () =>
    safe(async () => {
      const all = await Category.find({ visible: true }).sort({ order: 1, "name.es": 1 }).select("slug name image parent order").lean();
      const roots = all.filter((c) => !c.parent);
      return roots.map((r) => ({ ...r, children: all.filter((c) => String(c.parent) === String(r._id)) }));
    }, []),
  ["category-tree-v2"],
  { tags: [TAGS.categories], revalidate: DAY },
);

export const getBrands = unstable_cache(
  () => safe(() => Brand.find({ visible: true }).sort({ order: 1, name: 1 }).select("slug name logo description").lean(), []),
  ["brands-v2"],
  { tags: [TAGS.brands], revalidate: DAY },
);

export const getHeroSlides = unstable_cache(
  () => safe(() => HeroSlide.find({ active: true }).sort({ order: 1 }).lean(), []),
  ["hero-v1"],
  { tags: [TAGS.home], revalidate: DAY },
);

export const getBanners = unstable_cache(
  (placement: string) => safe(() => PromotionalBanner.find({ active: true, placement }).sort({ order: 1 }).lean(), []),
  ["banners-v1"],
  { tags: [TAGS.home], revalidate: DAY },
);

export const getPage = unstable_cache(
  (slug: string) => safe(() => PageContent.findOne({ slug }).lean(), null),
  ["page-v1"],
  { tags: [TAGS.content], revalidate: DAY },
);

export const getBlogPosts = unstable_cache(
  (limit: number, skip: number = 0) =>
    safe(
      () => BlogPost.find({ status: "published" }).sort({ publishedAt: -1 }).skip(skip).limit(limit).select("slug title excerpt cover publishedAt tags").lean(),
      [],
    ),
  ["blog-list-v1"],
  { tags: [TAGS.blog], revalidate: DAY },
);

export const getBlogPost = unstable_cache(
  (slug: string) => safe(() => BlogPost.findOne({ slug, status: "published" }).lean(), null),
  ["blog-post-v1"],
  { tags: [TAGS.blog], revalidate: DAY },
);

export const getFaqs = unstable_cache(
  (group?: string) => safe(() => FAQ.find({ active: true, ...(group ? { group } : {}) }).sort({ order: 1 }).lean(), []),
  ["faq-v1"],
  { tags: [TAGS.content], revalidate: DAY },
);

export const getTestimonials = unstable_cache(
  () => safe(() => Testimonial.find({ active: true }).sort({ order: 1 }).lean(), []),
  ["testimonials-v1"],
  { tags: [TAGS.content], revalidate: DAY },
);

export const getTeam = unstable_cache(
  () => safe(() => TeamMember.find({ active: true }).sort({ order: 1 }).lean(), []),
  ["team-v1"],
  { tags: [TAGS.content], revalidate: DAY },
);

/** Only approved, real reviews. */
export const getLatestReviews = unstable_cache(
  (limit: number) =>
    safe(
      () => Review.find({ status: "approved" }).sort({ createdAt: -1 }).limit(limit).populate("product", "slug name").select("authorName rating text verifiedPurchase product createdAt").lean(),
      [],
    ),
  ["reviews-latest-v1"],
  { tags: [TAGS.reviews], revalidate: 3600 },
);

export const getMembershipPlan = unstable_cache(
  () => safe(() => MembershipPlan.findOne({ slug: "vip" }).lean(), null),
  ["vip-plan-v1"],
  { tags: [TAGS.membership], revalidate: DAY },
);

export const getShippingRules = unstable_cache(
  () => safe(() => ShippingRule.find({ active: true }).sort({ order: 1 }).lean(), []),
  ["shipping-rules-v1"],
  { tags: [TAGS.shipping], revalidate: DAY },
);

/**
 * Current flash sale. Cached briefly; expiry is always re-checked by the
 * caller against `endsAt` and enforced again at checkout on the server.
 */
export const getActiveFlashSale = unstable_cache(
  () =>
    safe(async () => {
      const now = new Date();
      return FlashSale.findOne({ active: true, startsAt: { $lte: now }, endsAt: { $gt: now } })
        .sort({ endsAt: 1 })
        .populate({ path: "items.product", select: "slug name images priceCents stock status brand", match: { status: "published" } })
        .lean();
    }, null),
  ["flash-active-v1"],
  { tags: [TAGS.promos], revalidate: 60 },
);
