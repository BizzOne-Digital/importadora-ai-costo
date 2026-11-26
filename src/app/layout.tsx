import type { Metadata, Viewport } from "next";
import { Inter, Manrope } from "next/font/google";
import { Toaster } from "sonner";
import { getLocale, getMessages } from "@/lib/i18n";
import { I18nProvider } from "@/components/providers/I18nProvider";
import { siteUrl } from "@/config/site";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", weight: ["600", "700", "800"], display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const es = locale === "es";
  const title = es ? "Importadora Al Costo | Productos de uñas y belleza al costo en Ecuador" : "Importadora Al Costo | Nail & beauty products at cost in Ecuador";
  const description = es
    ? "Productos profesionales para uñas, cabello, cuidado de la piel y belleza a precios reales al costo. Mayorista y minorista en Ambato con envíos a todo el Ecuador."
    : "Professional nail, hair, skincare and beauty products at real at-cost prices. Wholesale and retail in Ambato with shipping across Ecuador.";
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: title, template: "%s | Importadora Al Costo" },
    description,
    openGraph: { type: "website", siteName: "Importadora Al Costo", locale: es ? "es_EC" : "en_US", title, description },
    twitter: { card: "summary_large_image", title, description },
  };
}

export const viewport: Viewport = { themeColor: "#051C43", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  return (
    <html lang={locale} className={`${inter.variable} ${manrope.variable}`} suppressHydrationWarning>
      <body className="min-h-dvh">
        <I18nProvider locale={locale} messages={getMessages(locale)}>
          {children}
        </I18nProvider>
        <Toaster position="top-center" richColors closeButton />
      </body>
    </html>
  );
}
