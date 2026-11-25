/**
 * Site imagery supplied for the project (illustrative product scenes, not photos of
 * the actual store inventory). Admin-uploaded images override these where available.
 */
const H = "/images/hero";
const C = "/images/categories";
const B = "/images/banners";

export const IMG = {
  heroDesktop: `${H}/hero-main-desktop.webp`,
  heroMobile: `${H}/hero-main-mobile.webp`,
  slideNails: `${H}/slide-nails.webp`,
  slideBeauty: `${H}/slide-beauty-hair.webp`,
  slideWholesale: `${H}/slide-wholesale.webp`,
  bannerNails: `${B}/banner-unas.webp`,
  bannerBeauty: `${B}/banner-belleza.webp`,
  bannerWholesale: `${B}/banner-mayoreo.webp`,
  wholesale: `${B}/wholesale-section.webp`,
  vip: `${B}/vip-banner.webp`,
  pageBanner: `${B}/page-banner.webp`,
  about: "/images/about/equipos-unas.webp",
  categories: {
    "esmaltes-y-geles": `${C}/cat-esmaltes-geles.webp`,
    "sistema-acrilico": `${C}/cat-sistema-acrilico.webp`,
    "preparadores-y-tratamientos": `${C}/cat-preparadores.webp`,
    "equipos-electricos": `${C}/cat-equipos-electricos.webp`,
    "herramientas-y-consumibles": `${C}/cat-herramientas.webp`,
    "decoracion-nail-art": `${C}/cat-nail-art.webp`,
    "cuidado-del-cabello": `${C}/cat-cabello.webp`,
    "cuidado-de-la-piel": `${C}/cat-piel.webp`,
    maquillaje: `${C}/cat-maquillaje.webp`,
    "articulos-varios": `${C}/cat-varios.webp`,
    "combos-y-kits": `${C}/cat-combos-kits.webp`,
  } as Record<string, string>,
  blog: ["/images/blogs/esmaltes.webp", "/images/blogs/acrilico.webp", "/images/blogs/cabello.webp", `${C}/cat-herramientas.webp`, `${C}/cat-nail-art.webp`, `${C}/cat-equipos-electricos.webp`],
};
