/**
 * Idempotent seed: taxonomy, brands, settings, VIP plan (inactive), booking types,
 * store pickup, FAQs, draft blog posts and DRAFT products without prices.
 * Never seeds fake prices, orders, reviews or customers.
 *
 *   npm run seed
 */
import "dotenv/config"; // also loads .env; .env.local is loaded via tsx --env-file-if-exists
import mongoose from "mongoose";
import { Category, Brand, Product } from "../src/models/catalog";
import { MembershipPlan, ShippingRule } from "../src/models/commerce";
import { SiteSettings, BookingType, BookingAvailability, FAQ, BlogPost } from "../src/models/content";

const slug = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
type L = { es: string; en: string };

const TAXONOMY: { slug: string; name: L; children: L[] }[] = [
  { slug: "esmaltes-y-geles", name: { es: "Esmaltes y Geles", en: "Polishes & Gels" }, children: [
    { es: "Esmaltes tradicionales", en: "Regular polishes" }, { es: "Esmaltes semipermanentes", en: "Gel polishes" }, { es: "Gel Evolution", en: "Gel Evolution" },
    { es: "Base Coat", en: "Base Coat" }, { es: "Rubber Base", en: "Rubber Base" }, { es: "Top Coat brillante", en: "Glossy Top Coat" }, { es: "Top Coat mate", en: "Matte Top Coat" },
    { es: "Builder Gel", en: "Builder Gel" }, { es: "Polygel", en: "Polygel" }, { es: "TechGel", en: "TechGel" }, { es: "Gel vitral", en: "Stained glass gel" },
    { es: "Gel liner", en: "Liner gel" }, { es: "Cat Eye", en: "Cat Eye" }, { es: "Gel Paint", en: "Gel Paint" } ] },
  { slug: "sistema-acrilico", name: { es: "Sistema Acrílico y Esculpido", en: "Acrylic & Sculpting System" }, children: [
    { es: "Polvo acrílico cristal", en: "Clear acrylic powder" }, { es: "Polvo acrílico cover", en: "Cover acrylic powder" }, { es: "Polvo acrílico blanco", en: "White acrylic powder" },
    { es: "Polvo acrílico de color", en: "Color acrylic powder" }, { es: "Monómero", en: "Monomer" }, { es: "Tips naturales", en: "Natural tips" }, { es: "Tips cristal", en: "Clear tips" },
    { es: "Tips Soft Gel / Gel-X", en: "Soft Gel / Gel-X tips" }, { es: "Press On", en: "Press On" }, { es: "Moldes", en: "Forms" }, { es: "Resina y pegamento", en: "Resin & glue" }, { es: "Vasos dappen", en: "Dappen dishes" } ] },
  { slug: "preparadores-y-tratamientos", name: { es: "Preparadores y Tratamientos", en: "Prep & Treatments" }, children: [
    { es: "Nail Prep", en: "Nail Prep" }, { es: "Deshidratadores", en: "Dehydrators" }, { es: "Primer", en: "Primer" }, { es: "Ultrabond", en: "Ultrabond" }, { es: "Protein Bond", en: "Protein Bond" },
    { es: "Removedores mágicos", en: "Magic removers" }, { es: "Acetona pura", en: "Pure acetone" }, { es: "Cleanser", en: "Cleanser" }, { es: "Aceites de cutícula", en: "Cuticle oils" }, { es: "Tratamientos fortalecedores", en: "Strengthening treatments" } ] },
  { slug: "equipos-electricos", name: { es: "Equipos Eléctricos", en: "Electrical Equipment" }, children: [
    { es: "Lámparas UV/LED", en: "UV/LED lamps" }, { es: "Tornos alámbricos", en: "Corded drills" }, { es: "Tornos inalámbricos", en: "Cordless drills" }, { es: "Extractores de polvo", en: "Dust collectors" }, { es: "Lámparas LED de mesa", en: "LED desk lamps" } ] },
  { slug: "herramientas-y-consumibles", name: { es: "Herramientas y Consumibles", en: "Tools & Consumables" }, children: [
    { es: "Pinceles Kolinsky", en: "Kolinsky brushes" }, { es: "Pinceles liner", en: "Liner brushes" }, { es: "Pinceles para gel", en: "Gel brushes" }, { es: "Alicates de cutícula", en: "Cuticle nippers" },
    { es: "Empujadores", en: "Pushers" }, { es: "Cortadores de tips", en: "Tip cutters" }, { es: "Limas", en: "Files" }, { es: "Pulidores", en: "Buffers" }, { es: "Brocas", en: "Drill bits" },
    { es: "Bandas de lija", en: "Sanding bands" }, { es: "Gasas sin pelusa", en: "Lint-free wipes" }, { es: "Palitos de naranjo", en: "Orange sticks" }, { es: "Brochas para polvo", en: "Dust brushes" }, { es: "Guantes de nitrilo", en: "Nitrile gloves" } ] },
  { slug: "decoracion-nail-art", name: { es: "Decoración Nail Art", en: "Nail Art Decoration" }, children: [
    { es: "Cristales y piedras", en: "Crystals & rhinestones" }, { es: "Efecto espejo / cromo", en: "Mirror / chrome effects" }, { es: "Glitter", en: "Glitter" }, { es: "Foils", en: "Foils" },
    { es: "Stickers", en: "Stickers" }, { es: "Charms 3D", en: "3D charms" }, { es: "Imanes Cat Eye", en: "Cat Eye magnets" }, { es: "Paletas de mezcla", en: "Mixing palettes" } ] },
  { slug: "cuidado-del-cabello", name: { es: "Cuidado del Cabello", en: "Hair Care" }, children: [
    { es: "Keratinas", en: "Keratins" }, { es: "Tratamientos capilares", en: "Hair treatments" }, { es: "Tintes", en: "Hair dyes" }, { es: "Herramientas térmicas", en: "Heat tools" }, { es: "Accesorios para cabello", en: "Hair accessories" } ] },
  { slug: "cuidado-de-la-piel", name: { es: "Cuidado de la Piel", en: "Skincare" }, children: [] },
  { slug: "maquillaje", name: { es: "Maquillaje", en: "Makeup" }, children: [] },
  { slug: "articulos-varios", name: { es: "Artículos Varios", en: "Assorted Goods" }, children: [] },
  { slug: "combos-y-kits", name: { es: "Combos y Kits", en: "Bundles & Kits" }, children: [] },
];

const BRANDS = ["Mia Secret", "Masglo", "Organic Nails", "Legacy Nails", "Coquetas", "Clover Beauty", "Rodher", "Angela Beauty", "Opzia", "Glam Nails", "G Nails", "Gelish", "CND", "IBD"];

const BLOG: { title: L; excerpt: L }[] = [
  { title: { es: "Cómo elegir el esmalte ideal", en: "How to choose the right nail polish" }, excerpt: { es: "Diferencias entre esmalte tradicional, semipermanente y gel.", en: "Differences between regular, gel polish and gel." } },
  { title: { es: "Herramientas esenciales para manicuristas", en: "Essential tools for nail technicians" }, excerpt: { es: "Lo básico para empezar tu kit profesional.", en: "The basics to start your professional kit." } },
  { title: { es: "Gel, acrílico o polygel: ¿cuál elegir?", en: "Gel, acrylic or polygel: which to choose?" }, excerpt: { es: "Ventajas y usos de cada sistema.", en: "Pros and uses of each system." } },
  { title: { es: "Cuidado del cabello en casa", en: "Hair care at home" }, excerpt: { es: "Rutinas simples para un cabello saludable.", en: "Simple routines for healthy hair." } },
  { title: { es: "Tendencias de nail art", en: "Nail art trends" }, excerpt: { es: "Ideas y técnicas en tendencia.", en: "Trending ideas and techniques." } },
  { title: { es: "Guía para emprender en uñas", en: "Guide to starting a nail business" }, excerpt: { es: "Pasos para comenzar tu negocio de uñas.", en: "Steps to start your nail business." } },
];

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is required");
  await mongoose.connect(uri);
  await Promise.all([Category, Brand, Product, MembershipPlan, ShippingRule, SiteSettings, BookingType, FAQ, BlogPost].map((m) => m.syncIndexes()));

  let order = 0;
  for (const root of TAXONOMY) {
    const r = await Category.findOneAndUpdate({ slug: root.slug }, { $setOnInsert: { slug: root.slug, name: root.name, order: order++, visible: true } }, { upsert: true, returnDocument: "after" });
    let o = 0;
    for (const c of root.children) {
      const s = slug(`${root.slug.split("-")[0]}-${c.es}`);
      await Category.updateOne({ slug: s }, { $setOnInsert: { slug: s, name: c, parent: r._id, order: o++, visible: true } }, { upsert: true });
    }
  }
  for (const [i, name] of BRANDS.entries()) await Brand.updateOne({ slug: slug(name) }, { $setOnInsert: { slug: slug(name), name, order: i, visible: true } }, { upsert: true });

  await SiteSettings.updateOne({ key: "main" }, {
    $setOnInsert: {
      key: "main",
      contact: { email: "importadoraalcosto@yahoo.com", phone: "0984862588", whatsapp: "", address: "Calle Bolívar 935 y Calle Eloy Alfaro, Centro Comercial Boulevard Ambato, Ambato, Ecuador", whatsappMessage: { es: "Hola, quisiera información sobre sus productos.", en: "Hello, I would like information about your products." } },
      hours: { es: "Lunes a sábado, 09:00 – 18:00", en: "Monday to Saturday, 09:00 – 18:00" },
      social: { tiktok: "https://www.tiktok.com/@importadoraalcosto", instagram: "", facebook: "" },
      shipping: { freeThresholdCents: 0, vipFreeShipping: true, taxPercent: 0 },
      payments: { cardEnabled: false, qrEnabled: false },
      welcomePopup: { enabled: true, firstPercent: 5, secondPercent: 10 },
    },
  }, { upsert: true });

  await MembershipPlan.updateOne({ slug: "vip" }, {
    $setOnInsert: {
      slug: "vip", name: { es: "Membresía VIP al Costo", en: "VIP Membership at Cost" }, priceCents: 2500, interval: "month", active: false, minOrderCents: 20000, maxWeightLb: 10,
      benefits: [{ es: "Envíos gratis ilimitados a todo el Ecuador en compras mayores a $200 (hasta 10 lb)", en: "Unlimited free shipping across Ecuador on purchases over $200 (up to 10 lb)" }, { es: "Acceso prioritario a ofertas", en: "Priority access to offers" }, { es: "Promociones exclusivas", en: "Exclusive promotions" }],
      freeShipping: true, freeShippingScope: { es: "Cada compra debe ser mayor a $200 y no exceder 10 libras.", en: "Each purchase must be over $200 and not exceed 10 pounds." },
    },
  }, { upsert: true });

  // Store pickup is real (known address). Delivery rates are pending from the client.
  await ShippingRule.updateOne({ method: "pickup", province: "Tungurahua" }, {
    $setOnInsert: { name: { es: "Retiro en tienda (Ambato)", en: "Store pickup (Ambato)" }, province: "Tungurahua", cities: [], rateCents: 0, etaDays: "Lun–Sáb 09:00–18:00", method: "pickup", active: true, order: 0 },
  }, { upsert: true });

  const types = [
    { slug: "asesoria-productos", name: { es: "Asesoría de productos", en: "Product advice" }, description: { es: "Te ayudamos a elegir productos para uñas y belleza.", en: "We help you choose nail and beauty products." } },
    { slug: "compra-mayorista", name: { es: "Compra al por mayor", en: "Wholesale purchase" }, description: { es: "Cotización y asesoría para pedidos por volumen.", en: "Quote and advice for volume orders." } },
    { slug: "visita-tienda", name: { es: "Visita a la tienda", en: "Store visit" }, description: { es: "Agenda tu visita a nuestra tienda en Ambato.", en: "Schedule your visit to our Ambato store." } },
  ];
  for (const t of types) await BookingType.updateOne({ slug: t.slug }, { $setOnInsert: { ...t, durationMin: 30, requiresApproval: true, active: true } }, { upsert: true });
  await BookingAvailability.updateOne({ key: "main" }, { $setOnInsert: { key: "main", weekdays: [1, 2, 3, 4, 5, 6], open: "09:00", close: "18:00", blockedDates: [], capacityPerSlot: 1 } }, { upsert: true });

  if (!(await FAQ.estimatedDocumentCount())) {
    await FAQ.insertMany([
      { group: "general", order: 0, question: { es: "¿Dónde está ubicada la tienda?", en: "Where is the store located?" }, answer: { es: "Calle Bolívar 935 y Calle Eloy Alfaro, Centro Comercial Boulevard Ambato, Ambato, Ecuador.", en: "Calle Bolívar 935 y Calle Eloy Alfaro, Centro Comercial Boulevard Ambato, Ambato, Ecuador." } },
      { group: "general", order: 1, question: { es: "¿Cuál es el horario de atención?", en: "What are your opening hours?" }, answer: { es: "Lunes a sábado de 09:00 a 18:00.", en: "Monday to Saturday, 09:00 to 18:00." } },
      { group: "shipping", order: 2, question: { es: "¿Hacen envíos a todo el Ecuador?", en: "Do you ship across Ecuador?" }, answer: { es: "Sí. El costo y tiempo dependen de la ciudad de destino y se muestran al momento del pago.", en: "Yes. Cost and time depend on the destination city and are shown at the time of payment." } },
      { group: "general", order: 3, question: { es: "¿Venden al por mayor?", en: "Do you sell wholesale?" }, answer: { es: "Sí, vendemos al por mayor y al por menor. Solicita una cotización desde la sección mayorista.", en: "Yes, we sell wholesale and retail. Request a quote from the wholesale section." } },
      { group: "membership", order: 4, question: { es: "¿Puedo cancelar la membresía VIP?", en: "Can I cancel the VIP membership?" }, answer: { es: "Sí, en cualquier momento desde tu cuenta. Los beneficios se mantienen hasta el fin del periodo pagado.", en: "Yes, anytime from your account. Benefits remain until the end of the paid period." } },
    ]);
  }

  for (const [i, b] of BLOG.entries()) {
    await BlogPost.updateOne({ slug: slug(b.title.es) }, {
      $setOnInsert: { slug: slug(b.title.es), title: b.title, excerpt: b.excerpt, body: { es: `${b.excerpt.es}\n\n**Borrador:** contenido pendiente de redacción y revisión.`, en: `${b.excerpt.en}\n\n**Draft:** content pending writing and review.` }, status: "draft", tags: [], publishedAt: null, order: i },
    }, { upsert: true });
  }

  // Draft products: no prices/stock (pending from client). Not visible until published with real data.
  const cat = await Category.findOne({ slug: "equipos-electricos" });
  const drafts = [
    { sku: "DRAFT-LAMP-UVLED", name: { es: "Lámpara UV/LED profesional", en: "Professional UV/LED lamp" } },
    { sku: "DRAFT-DRILL-WL", name: { es: "Torno eléctrico inalámbrico", en: "Cordless nail drill" } },
  ];
  for (const d of drafts) await Product.updateOne({ sku: d.sku }, { $setOnInsert: { ...d, slug: slug(d.name.es), category: cat?._id, status: "draft", priceCents: null, stock: 0 } }, { upsert: true });

  console.log("Seed completed.");
  await mongoose.disconnect();
}

main().catch(async (e) => {
  console.error(e);
  await mongoose.disconnect();
  process.exit(1);
});
