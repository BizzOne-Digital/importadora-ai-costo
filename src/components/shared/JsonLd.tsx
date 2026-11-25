import { siteUrl } from "@/config/site";
import type { Settings } from "@/services/site";

/** Safe JSON-LD script (escapes "<" to prevent breaking out of the script tag). */
export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

export function OrganizationJsonLd({ settings }: { settings: Settings }) {
  const url = siteUrl();
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "Store",
        name: "Importadora Al Costo",
        url,
        logo: `${url}${settings.logo || "/images/brand/logo-temp.svg"}`,
        email: settings.contact.email,
        telephone: settings.contact.phone,
        slogan: "Calidad, Variedad y los Mejores Precios",
        address: { "@type": "PostalAddress", streetAddress: "Calle Bolívar 935 y Calle Eloy Alfaro, Centro Comercial Boulevard Ambato", addressLocality: "Ambato", addressRegion: "Tungurahua", addressCountry: "EC" },
        openingHoursSpecification: [{ "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], opens: "09:00", closes: "18:00" }],
        areaServed: "EC",
        sameAs: [settings.social.tiktok, settings.social.instagram, settings.social.facebook].filter(Boolean),
      }}
    />
  );
}

export function BreadcrumbJsonLd({ items }: { items: { name: string; href: string }[] }) {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: siteUrl() + it.href })),
      }}
    />
  );
}
