import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { WhatsAppFloat } from "@/components/layout/WhatsAppFloat";
import { WelcomePopup } from "@/components/home/WelcomePopup";
import { Reveal } from "@/components/shared/Reveal";
import { SplashScreen } from "@/components/layout/SplashScreen";
import { StoreProvider } from "@/components/providers/StoreProvider";
import { getSessionUser } from "@/lib/auth";
import { getSettings } from "@/services/site";
import { getLocale } from "@/lib/i18n";
import { tr } from "@/lib/format";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const [user, s, locale] = await Promise.all([getSessionUser(), getSettings(), getLocale()]);
  return (
    <StoreProvider signedIn={!!user}>
      <SplashScreen />
      <a href="#main" className="sr-only z-[100] rounded bg-gold px-4 py-2 font-bold text-navy focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        {locale === "es" ? "Saltar al contenido" : "Skip to content"}
      </a>
      <Header />
      <main id="main" className="min-h-[60vh]">{children}</main>
      <Footer />
      <WhatsAppFloat number={s.contact.whatsapp} message={tr(s.contact.whatsappMessage, locale)} />
      {s.welcomePopup.enabled && <WelcomePopup first={s.welcomePopup.firstPercent} second={s.welcomePopup.secondPercent} />}
      <Reveal />
    </StoreProvider>
  );
}
