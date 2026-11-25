/** Fallback business data used until the admin saves Site Settings. */
export const SITE_DEFAULTS = {
  name: "Importadora Al Costo",
  owner: "Cecibel Araujo",
  email: "importadoraalcosto@yahoo.com", // TODO confirm spelling against intake
  phone: "0984862588",
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "", // hidden until confirmed
  address: "Calle Bolívar 935 y Calle Eloy Alfaro, Centro Comercial Boulevard Ambato, Ambato, Ecuador",
  hours: { es: "Lunes a sábado, 09:00 – 18:00", en: "Monday to Saturday, 09:00 – 18:00" },
  social: { tiktok: "https://www.tiktok.com/@importadoraalcosto", instagram: "", facebook: "" },
  about: {
    es: "Somos un espacio comercial especializado en productos de uñas y en una amplia variedad de artículos seleccionados al costo. Nuestra misión es acercar insumos esenciales para uñas y hallazgos de gran valor en múltiples categorías a precios directos y competitivos, ofreciendo calidad, variedad y excelentes oportunidades en cada visita.",
    en: "We are a retail space specializing in nail products and a wide variety of items selected at cost. Our mission is to bring essential nail supplies and great-value finds across many categories at direct, competitive prices, offering quality, variety and excellent opportunities on every visit.",
  },
};

export const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

/** Cache tags — admin mutations call revalidateTag on these. */
export const TAGS = {
  settings: "settings",
  categories: "categories",
  brands: "brands",
  products: "products",
  home: "home",
  content: "content",
  blog: "blog",
  promos: "promos",
  shipping: "shipping",
  membership: "membership",
  reviews: "reviews",
} as const;

export const EC_PROVINCES = [
  "Azuay", "Bolívar", "Cañar", "Carchi", "Chimborazo", "Cotopaxi", "El Oro", "Esmeraldas", "Galápagos", "Guayas", "Imbabura", "Loja",
  "Los Ríos", "Manabí", "Morona Santiago", "Napo", "Orellana", "Pastaza", "Pichincha", "Santa Elena", "Santo Domingo de los Tsáchilas",
  "Sucumbíos", "Tungurahua", "Zamora Chinchipe",
];
