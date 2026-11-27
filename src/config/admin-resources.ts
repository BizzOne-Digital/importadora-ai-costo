/**
 * Declarative admin resources. Shared by the admin UI (forms/tables) and the
 * server (validation + whitelisting). No server-only imports here.
 */
export type FieldType =
  | "text" | "textarea" | "l10n" | "l10nArea" | "number" | "money" | "boolean" | "select" | "date"
  | "image" | "images" | "ref" | "refs" | "tags" | "array" | "slug";

export type Field = {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  options?: { value: string; label: string }[];
  ref?: string; // resource key for ref/refs
  refFilter?: string; // e.g. "root" for top-level categories
  folder?: "products" | "gallery" | "pages" | "misc";
  fields?: Field[]; // for array
  help?: string;
  default?: unknown;
  table?: boolean; // show as list column
  from?: string; // slug source field
};

export type Resource = {
  key: string;
  label: string;
  singular: string;
  model: string;
  fields: Field[];
  search?: string[];
  sort?: Record<string, 1 | -1>;
  tags: string[];
  adminOnly?: boolean;
  titleField: string;
};

const L = (name: string, label: string, required = false, table = false): Field => ({ name, label, type: "l10n", required, table });
const LA = (name: string, label: string): Field => ({ name, label, type: "l10nArea" });

export const RESOURCES: Record<string, Resource> = {
  products: {
    key: "products", label: "Productos", singular: "Producto", model: "Product", titleField: "name.es",
    search: ["name.es", "sku", "slug"], sort: { updatedAt: -1 }, tags: ["products", "home"],
    fields: [
      { name: "images", label: "Imágenes", type: "images", folder: "products", table: true },
      L("name", "Nombre", true, true),
      { name: "slug", label: "Slug (URL)", type: "slug", from: "name.es", required: true },
      { name: "sku", label: "SKU", type: "text", required: true, table: true },
      { name: "status", label: "Estado", type: "select", options: [{ value: "draft", label: "Borrador" }, { value: "published", label: "Publicado" }, { value: "archived", label: "Archivado" }], default: "draft", table: true },
      { name: "category", label: "Categoría", type: "ref", ref: "categories", refFilter: "root" },
      { name: "subcategory", label: "Subcategoría", type: "ref", ref: "categories" },
      { name: "brand", label: "Marca", type: "ref", ref: "brands" },
      { name: "priceCents", label: "Precio (USD)", type: "money", table: true, help: "Vacío = no se puede comprar. Precios reales pendientes del cliente." },
      { name: "compareAtCents", label: "Precio anterior (USD)", type: "money" },
      { name: "stock", label: "Stock", type: "number", default: 0, table: true },
      { name: "weightLb", label: "Peso de envío (libras)", type: "number", default: 0, help: "Necesario para el envío gratis VIP (pedidos de hasta 10 lb). 0 = desconocido." },
      { name: "lowStockThreshold", label: "Alerta de stock bajo", type: "number", default: 5 },
      { name: "inquiryOnly", label: "Solo consulta (Consultar precio)", type: "boolean" },
      { name: "featured", label: "Destacado (Más vendidos)", type: "boolean" },
      { name: "isWholesale", label: "Producto mayorista", type: "boolean" },
      { name: "wholesaleTiers", label: "Precios por volumen", type: "array", fields: [{ name: "minQty", label: "Desde (unid.)", type: "number", required: true }, { name: "priceCents", label: "Precio (USD)", type: "money", required: true }] },
      {
        name: "variants", label: "Variantes", type: "array", help: "Si hay variantes, el stock se maneja por variante.",
        fields: [
          { name: "sku", label: "SKU", type: "text", required: true }, L("name", "Nombre"), { name: "color", label: "Color (hex)", type: "text" },
          { name: "size", label: "Tamaño", type: "text" }, { name: "priceCents", label: "Precio (USD)", type: "money" }, { name: "stock", label: "Stock", type: "number", default: 0 }, { name: "weightLb", label: "Peso (lb, opcional)", type: "number" },
          { name: "image", label: "Imagen", type: "image", folder: "products" },
        ],
      },
      LA("shortDescription", "Descripción corta"), LA("description", "Descripción"), LA("specifications", "Especificaciones"), LA("usage", "Modo de uso"),
      { name: "keywords", label: "Palabras clave de búsqueda", type: "tags" },
      { name: "related", label: "Productos relacionados", type: "refs", ref: "products" },
      { name: "bundle", label: "Comprados juntos (combo curado)", type: "refs", ref: "products" },
      L("seo.title", "SEO título"), L("seo.description", "SEO descripción"),
    ],
  },
  categories: {
    key: "categories", label: "Categorías", singular: "Categoría", model: "Category", titleField: "name.es",
    search: ["name.es", "slug"], sort: { order: 1 }, tags: ["categories", "products"],
    fields: [
      { name: "image", label: "Imagen", type: "image", folder: "gallery", table: true },
      L("name", "Nombre", true, true), { name: "slug", label: "Slug", type: "slug", from: "name.es", required: true },
      { name: "parent", label: "Categoría padre", type: "ref", ref: "categories", refFilter: "root", table: true },
      LA("description", "Descripción"), { name: "order", label: "Orden", type: "number", default: 0, table: true }, { name: "visible", label: "Visible", type: "boolean", default: true, table: true },
    ],
  },
  brands: {
    key: "brands", label: "Marcas", singular: "Marca", model: "Brand", titleField: "name",
    search: ["name", "slug"], sort: { order: 1 }, tags: ["brands", "products"],
    fields: [
      { name: "logo", label: "Logo (autorizado)", type: "image", folder: "gallery", table: true },
      { name: "name", label: "Nombre", type: "text", required: true, table: true }, { name: "slug", label: "Slug", type: "slug", from: "name", required: true },
      LA("description", "Descripción"), { name: "order", label: "Orden", type: "number", default: 0, table: true }, { name: "visible", label: "Visible", type: "boolean", default: true, table: true },
    ],
  },
  coupons: {
    key: "coupons", label: "Cupones", singular: "Cupón", model: "Coupon", titleField: "code",
    search: ["code"], sort: { createdAt: -1 }, tags: ["promos"],
    fields: [
      { name: "code", label: "Código", type: "text", required: true, table: true }, L("label", "Etiqueta"),
      { name: "type", label: "Tipo", type: "select", required: true, table: true, options: [{ value: "percent", label: "Porcentaje" }, { value: "fixed", label: "Monto fijo" }, { value: "free_shipping", label: "Envío gratis" }] },
      { name: "value", label: "Valor (% o centavos USD)", type: "number", default: 0, table: true, help: "Porcentaje (ej. 10) o monto fijo en centavos (ej. 500 = $5.00)" },
      { name: "scope", label: "Alcance", type: "select", default: "all", options: [{ value: "all", label: "Todo" }, { value: "products", label: "Productos" }, { value: "categories", label: "Categorías" }, { value: "wholesale", label: "Mayorista" }, { value: "vip", label: "Solo VIP" }] },
      { name: "products", label: "Productos elegibles", type: "refs", ref: "products" }, { name: "categories", label: "Categorías elegibles", type: "refs", ref: "categories" },
      { name: "minOrderCents", label: "Pedido mínimo (USD)", type: "money" }, { name: "maxDiscountCents", label: "Descuento máximo (USD)", type: "money" },
      { name: "startsAt", label: "Inicio", type: "date" }, { name: "endsAt", label: "Fin", type: "date" },
      { name: "usageLimit", label: "Límite de usos (0 = ilimitado)", type: "number", default: 0 }, { name: "perCustomerLimit", label: "Usos por cliente", type: "number", default: 1 },
      { name: "usedCount", label: "Usos", type: "number", table: true, default: 0, help: "Solo lectura (se actualiza automáticamente)" },
      { name: "stackable", label: "Combinable con otros descuentos", type: "boolean" }, { name: "requiresAccount", label: "Requiere cuenta", type: "boolean", default: true },
      { name: "active", label: "Activo", type: "boolean", default: true, table: true },
    ],
  },
  "flash-sales": {
    key: "flash-sales", label: "Ofertas relámpago", singular: "Campaña", model: "FlashSale", titleField: "title.es",
    sort: { startsAt: -1 }, tags: ["promos", "home"],
    fields: [
      L("title", "Título", true, true), L("subtitle", "Subtítulo"),
      { name: "startsAt", label: "Inicio", type: "date", required: true, table: true }, { name: "endsAt", label: "Fin", type: "date", required: true, table: true },
      { name: "items", label: "Productos en oferta", type: "array", fields: [{ name: "product", label: "Producto", type: "ref", ref: "products", required: true }, { name: "salePriceCents", label: "Precio oferta (USD)", type: "money", required: true }, { name: "maxQty", label: "Máx. unidades (0 = sin límite)", type: "number", default: 0 }] },
      { name: "active", label: "Activa", type: "boolean", default: true, table: true },
    ],
  },
  "hero-slides": {
    key: "hero-slides", label: "Slider principal", singular: "Slide", model: "HeroSlide", titleField: "title.es",
    sort: { order: 1 }, tags: ["home"],
    fields: [
      { name: "imageDesktop", label: "Imagen escritorio (2400x1000)", type: "image", folder: "pages", required: true, table: true },
      { name: "imageMobile", label: "Imagen móvil (1080x1350)", type: "image", folder: "pages" },
      { name: "showLogo", label: "Slide de marca (logo centrado + botones principales)", type: "boolean" },
      L("title", "Título", false, true), L("subtitle", "Subtítulo"),
      { name: "ctas", label: "Botones", type: "array", fields: [L("label", "Texto"), { name: "href", label: "Enlace", type: "text" }, { name: "variant", label: "Color", type: "select", options: ["navy", "red", "green", "yellow"].map((v) => ({ value: v, label: v })) }] },
      { name: "order", label: "Orden", type: "number", default: 0, table: true }, { name: "active", label: "Activo", type: "boolean", default: true, table: true },
    ],
  },
  banners: {
    key: "banners", label: "Banners", singular: "Banner", model: "PromotionalBanner", titleField: "title.es",
    sort: { order: 1 }, tags: ["home"],
    fields: [
      { name: "image", label: "Imagen", type: "image", folder: "pages", table: true },
      { name: "placement", label: "Ubicación", type: "select", default: "home_trio", options: [{ value: "home_trio", label: "Inicio (3 banners)" }, { value: "wholesale", label: "Mayorista" }, { value: "category", label: "Categoría" }], table: true },
      L("title", "Título", true, true), L("subtitle", "Subtítulo"), L("cta", "Texto del botón"), { name: "href", label: "Enlace", type: "text", default: "/products" },
      { name: "tone", label: "Tono", type: "select", default: "navy", options: [{ value: "navy", label: "Azul" }, { value: "red", label: "Rojo" }, { value: "cream", label: "Crema" }] },
      { name: "order", label: "Orden", type: "number", default: 0 }, { name: "active", label: "Activo", type: "boolean", default: true, table: true },
    ],
  },
  blog: {
    key: "blog", label: "Blog", singular: "Artículo", model: "BlogPost", titleField: "title.es",
    search: ["title.es", "slug"], sort: { updatedAt: -1 }, tags: ["blog"],
    fields: [
      { name: "cover", label: "Portada (1200x800)", type: "image", folder: "pages", table: true },
      L("title", "Título", true, true), { name: "slug", label: "Slug", type: "slug", from: "title.es", required: true },
      LA("excerpt", "Resumen"), LA("body", "Contenido (## título, - lista, **negrita**)"), { name: "tags", label: "Etiquetas", type: "tags" },
      { name: "status", label: "Estado", type: "select", default: "draft", options: [{ value: "draft", label: "Borrador" }, { value: "published", label: "Publicado" }], table: true },
      { name: "publishedAt", label: "Fecha de publicación", type: "date", table: true },
    ],
  },
  faqs: {
    key: "faqs", label: "Preguntas frecuentes", singular: "Pregunta", model: "FAQ", titleField: "question.es",
    sort: { order: 1 }, tags: ["content"],
    fields: [L("question", "Pregunta", true, true), LA("answer", "Respuesta"), { name: "group", label: "Grupo", type: "select", default: "general", options: [{ value: "general", label: "General" }, { value: "membership", label: "Membresía" }, { value: "shipping", label: "Envíos" }, { value: "payments", label: "Pagos" }], table: true }, { name: "order", label: "Orden", type: "number", default: 0 }, { name: "active", label: "Activo", type: "boolean", default: true, table: true }],
  },
  testimonials: {
    key: "testimonials", label: "Testimonios", singular: "Testimonio", model: "Testimonial", titleField: "name",
    sort: { order: 1 }, tags: ["content"],
    fields: [{ name: "name", label: "Nombre (cliente real, con autorización)", type: "text", required: true, table: true }, L("role", "Rol"), LA("text", "Testimonio"), { name: "rating", label: "Calificación (1-5)", type: "number" }, { name: "image", label: "Foto", type: "image", folder: "gallery" }, { name: "order", label: "Orden", type: "number", default: 0 }, { name: "active", label: "Publicado", type: "boolean", table: true }],
  },
  team: {
    key: "team", label: "Equipo", singular: "Miembro", model: "TeamMember", titleField: "name",
    sort: { order: 1 }, tags: ["content"],
    fields: [{ name: "photo", label: "Foto", type: "image", folder: "gallery", table: true }, { name: "name", label: "Nombre", type: "text", required: true, table: true }, L("role", "Cargo"), LA("bio", "Biografía (real, aprobada)"), { name: "order", label: "Orden", type: "number", default: 0 }, { name: "active", label: "Publicado", type: "boolean", table: true }],
  },
  pages: {
    key: "pages", label: "Páginas (CMS)", singular: "Página", model: "PageContent", titleField: "title.es",
    sort: { slug: 1 }, tags: ["content"],
    fields: [
      { name: "slug", label: "Página", type: "select", required: true, table: true, options: ["about", "services", "pricing", "privacy-policy", "terms-and-conditions", "shipping-policy", "returns-policy", "membership-policy"].map((v) => ({ value: v, label: v })) },
      L("title", "Título", true, true), LA("body", "Contenido (## título, - lista, **negrita**)"), { name: "image", label: "Imagen de cabecera (1920x700)", type: "image", folder: "pages" },
      L("seo.title", "SEO título"), L("seo.description", "SEO descripción"),
    ],
  },
  shipping: {
    key: "shipping", label: "Envíos", singular: "Tarifa", model: "ShippingRule", titleField: "name.es",
    sort: { order: 1 }, tags: ["shipping"],
    fields: [
      L("name", "Nombre", true, true), { name: "province", label: "Provincia (* = todas)", type: "text", default: "*", required: true, table: true },
      { name: "cities", label: "Ciudades (vacío = todas)", type: "tags" }, { name: "rateCents", label: "Tarifa (USD)", type: "money", required: true, table: true },
      { name: "etaDays", label: "Tiempo estimado", type: "text" }, { name: "method", label: "Método", type: "select", default: "delivery", options: [{ value: "delivery", label: "Envío" }, { value: "pickup", label: "Retiro en tienda" }] },
      { name: "order", label: "Orden", type: "number", default: 0 }, { name: "active", label: "Activa", type: "boolean", default: true, table: true },
    ],
  },
  "booking-types": {
    key: "booking-types", label: "Tipos de reserva", singular: "Tipo", model: "BookingType", titleField: "name.es",
    tags: ["content"],
    fields: [L("name", "Nombre", true, true), { name: "slug", label: "Slug", type: "slug", from: "name.es", required: true }, LA("description", "Descripción"), { name: "durationMin", label: "Duración (min)", type: "number", default: 30, table: true }, { name: "requiresApproval", label: "Requiere aprobación", type: "boolean", default: true }, { name: "active", label: "Activo", type: "boolean", default: true, table: true }],
  },
  "membership-plans": {
    key: "membership-plans", label: "Plan VIP", singular: "Plan", model: "MembershipPlan", titleField: "name.es", adminOnly: true,
    tags: ["membership", "home"],
    fields: [
      L("name", "Nombre", true, true), { name: "slug", label: "Slug", type: "text", default: "vip", required: true },
      { name: "priceCents", label: "Precio mensual (USD)", type: "money", required: true, table: true },
      { name: "benefits", label: "Beneficios", type: "array", fields: [{ name: "es", label: "Beneficio (ES)", type: "text", required: true }, { name: "en", label: "Benefit (EN)", type: "text" }] },
      { name: "freeShipping", label: "Envío gratis", type: "boolean", default: true }, L("freeShippingScope", "Alcance del envío gratis"),
      { name: "minOrderCents", label: "Envío gratis VIP: compra mayor a (USD)", type: "money", default: 20000, required: true },
      { name: "maxWeightLb", label: "Envío gratis VIP: peso máximo (lb)", type: "number", default: 10, required: true },
      { name: "discountPercent", label: "Descuento VIP %", type: "number", default: 0 }, LA("terms", "Términos (una condición por línea)"),
      { name: "active", label: "Activo (solo con aprobación de la propietaria)", type: "boolean", table: true },
    ],
  },
};
