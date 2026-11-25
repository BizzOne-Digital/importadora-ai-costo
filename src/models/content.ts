import { LocalizedString, model, Schema } from "./_shared";

/* ---------------- Site settings (singleton key="main") ---------------- */
const SiteSettingsSchema = new Schema(
  {
    key: { type: String, default: "main", unique: true },
    logo: { type: String, default: "" },
    favicon: { type: String, default: "" },
    contact: {
      email: { type: String, default: "" },
      phone: { type: String, default: "" },
      whatsapp: { type: String, default: "" },
      whatsappMessage: LocalizedString,
      address: { type: String, default: "" },
      mapUrl: { type: String, default: "" },
    },
    hours: LocalizedString,
    social: { tiktok: String, instagram: String, facebook: String },
    announcement: [LocalizedString],
    benefits: [{ icon: String, label: LocalizedString }],
    seo: { title: LocalizedString, description: LocalizedString, ogImage: String },
    shipping: {
      freeThresholdCents: { type: Number, default: 0 }, // 0 = disabled
      vipFreeShipping: { type: Boolean, default: true },
      taxPercent: { type: Number, default: 0 }, // prices include VAT unless configured
    },
    payments: {
      cardEnabled: { type: Boolean, default: false },
      qrEnabled: { type: Boolean, default: false },
      qr: {
        bankName: String,
        accountHolder: String,
        accountNumber: String,
        accountType: String,
        idNumber: String,
        qrImage: String,
        instructions: LocalizedString,
      },
    },
    welcomePopup: {
      enabled: { type: Boolean, default: true },
      firstPercent: { type: Number, default: 5 },
      secondPercent: { type: Number, default: 10 },
    },
    sections: [{ key: String, visible: Boolean, order: Number }],
    footerText: LocalizedString,
  },
  { timestamps: true },
);
export const SiteSettings = model("SiteSettings", SiteSettingsSchema);

/* ---------------- Homepage blocks ---------------- */
const HeroSlideSchema = new Schema(
  {
    title: LocalizedString,
    subtitle: LocalizedString,
    imageDesktop: { type: String, required: true },
    imageMobile: { type: String, default: "" },
    showLogo: { type: Boolean, default: false },
    ctas: [{ label: LocalizedString, href: String, variant: { type: String, enum: ["navy", "red", "green", "yellow"] } }],
    order: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);
export const HeroSlide = model("HeroSlide", HeroSlideSchema);

const PromotionalBannerSchema = new Schema(
  {
    placement: { type: String, enum: ["home_trio", "wholesale", "category"], default: "home_trio" },
    title: LocalizedString,
    subtitle: LocalizedString,
    cta: LocalizedString,
    href: { type: String, default: "/products" },
    image: { type: String, default: "" },
    tone: { type: String, enum: ["navy", "red", "cream"], default: "navy" },
    order: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);
export const PromotionalBanner = model("PromotionalBanner", PromotionalBannerSchema);

/* ---------------- CMS ---------------- */
const PageContentSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true }, // about, services, privacy-policy, ...
    title: LocalizedString,
    body: LocalizedString, // markdown-lite (paragraphs, ## headings, - lists)
    image: { type: String, default: "" },
    seo: { title: LocalizedString, description: LocalizedString },
  },
  { timestamps: true },
);
export const PageContent = model("PageContent", PageContentSchema);

const BlogPostSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true },
    title: LocalizedString,
    excerpt: LocalizedString,
    body: LocalizedString,
    cover: { type: String, default: "" },
    tags: [String],
    status: { type: String, enum: ["draft", "published"], default: "draft", index: true },
    publishedAt: { type: Date, default: null, index: true },
  },
  { timestamps: true },
);
export const BlogPost = model("BlogPost", BlogPostSchema);

const FAQSchema = new Schema(
  { question: LocalizedString, answer: LocalizedString, group: { type: String, default: "general" }, order: { type: Number, default: 0 }, active: { type: Boolean, default: true } },
  { timestamps: true },
);
export const FAQ = model("FAQ", FAQSchema);

const TestimonialSchema = new Schema(
  { name: String, role: LocalizedString, text: LocalizedString, rating: { type: Number, min: 1, max: 5 }, image: String, active: { type: Boolean, default: false }, order: { type: Number, default: 0 } },
  { timestamps: true },
);
export const Testimonial = model("Testimonial", TestimonialSchema);

const TeamMemberSchema = new Schema(
  { name: String, role: LocalizedString, bio: LocalizedString, photo: String, order: { type: Number, default: 0 }, active: { type: Boolean, default: false } },
  { timestamps: true },
);
export const TeamMember = model("TeamMember", TeamMemberSchema);

/* ---------------- Leads ---------------- */
const SubscriberSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    whatsapp: { type: String, default: "" },
    consent: { type: Boolean, required: true },
    consentAt: { type: Date, required: true },
    source: { type: String, enum: ["popup", "newsletter", "checkout"], default: "newsletter" },
    locale: { type: String, default: "es" },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);
export const Subscriber = model("Subscriber", SubscriberSchema);

const ContactMessageSchema = new Schema(
  { name: String, email: String, phone: String, subject: String, message: String, status: { type: String, enum: ["new", "read", "archived"], default: "new" } },
  { timestamps: true },
);
export const ContactMessage = model("ContactMessage", ContactMessageSchema);

const WholesaleInquirySchema = new Schema(
  { name: String, business: String, email: String, phone: String, city: String, interest: String, message: String, status: { type: String, enum: ["new", "contacted", "closed"], default: "new" } },
  { timestamps: true },
);
export const WholesaleInquiry = model("WholesaleInquiry", WholesaleInquirySchema);

/* ---------------- Booking ---------------- */
const BookingTypeSchema = new Schema(
  { slug: { type: String, unique: true }, name: LocalizedString, description: LocalizedString, durationMin: { type: Number, default: 30 }, requiresApproval: { type: Boolean, default: true }, active: { type: Boolean, default: true } },
  { timestamps: true },
);
export const BookingType = model("BookingType", BookingTypeSchema);

const BookingAvailabilitySchema = new Schema(
  {
    key: { type: String, default: "main", unique: true },
    weekdays: { type: [Number], default: [1, 2, 3, 4, 5, 6] }, // 0 = Sunday
    open: { type: String, default: "09:00" },
    close: { type: String, default: "18:00" },
    blockedDates: [{ type: String }], // YYYY-MM-DD in America/Guayaquil
    capacityPerSlot: { type: Number, default: 1 },
  },
  { timestamps: true },
);
export const BookingAvailability = model("BookingAvailability", BookingAvailabilitySchema);

const BookingSchema = new Schema(
  {
    type: { type: Schema.Types.ObjectId, ref: "BookingType", required: true },
    user: { type: Schema.Types.ObjectId, ref: "User", default: null },
    name: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, required: true },
    whatsapp: { type: String, default: "" },
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, required: true },
    slotKey: { type: String, required: true }, // ISO start + capacity index; unique prevents double booking
    notes: { type: String, default: "" },
    status: { type: String, enum: ["pending", "confirmed", "completed", "cancelled"], default: "pending", index: true },
  },
  { timestamps: true },
);
BookingSchema.index({ startsAt: 1 });
BookingSchema.index({ slotKey: 1 }, { unique: true, partialFilterExpression: { status: { $in: ["pending", "confirmed"] } } });
export const Booking = model("Booking", BookingSchema);

/* ---------------- Uploads (binary stored in MongoDB) ---------------- */
const StoredUploadSchema = new Schema(
  {
    folder: { type: String, required: true, enum: ["products", "gallery", "pages", "misc"] },
    filename: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    data: { type: Buffer, required: true },
    alt: { type: String, default: "" },
  },
  { timestamps: true },
);
StoredUploadSchema.index({ folder: 1, filename: 1 }, { unique: true });
export const StoredUpload = model("StoredUpload", StoredUploadSchema);
