import { redirect } from "next/navigation";
import { connectDB } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { SiteSettings } from "@/models/content";
import { SITE_DEFAULTS } from "@/config/site";
import { SettingsForm } from "@/components/admin/SettingsForm";

export default async function SettingsAdmin() {
  const user = await getSessionUser();
  if (user?.role !== "admin") redirect("/admin");
  await connectDB();
  const s = JSON.parse(JSON.stringify((await SiteSettings.findOne({ key: "main" }).lean()) ?? {}));
  const initial = {
    logo: s.logo ?? "", favicon: s.favicon ?? "",
    contact: {
      email: s.contact?.email || SITE_DEFAULTS.email, phone: s.contact?.phone || SITE_DEFAULTS.phone, whatsapp: s.contact?.whatsapp ?? "",
      whatsappMessage: s.contact?.whatsappMessage ?? { es: "Hola, quisiera información sobre sus productos.", en: "Hello, I would like information about your products." },
      address: s.contact?.address || SITE_DEFAULTS.address, mapUrl: s.contact?.mapUrl ?? "",
    },
    hours: s.hours?.es ? s.hours : SITE_DEFAULTS.hours,
    social: { tiktok: s.social?.tiktok ?? SITE_DEFAULTS.social.tiktok, instagram: s.social?.instagram ?? "", facebook: s.social?.facebook ?? "" },
    shipping: { freeThresholdCents: s.shipping?.freeThresholdCents ?? 0, vipFreeShipping: s.shipping?.vipFreeShipping ?? true, taxPercent: s.shipping?.taxPercent ?? 0 },
    payments: {
      cardEnabled: s.payments?.cardEnabled ?? false, qrEnabled: s.payments?.qrEnabled ?? false,
      qr: { bankName: "", accountHolder: "", accountNumber: "", accountType: "", idNumber: "", qrImage: "", instructions: { es: "", en: "" }, ...(s.payments?.qr ?? {}) },
    },
    welcomePopup: { enabled: s.welcomePopup?.enabled ?? true, firstPercent: s.welcomePopup?.firstPercent ?? 5, secondPercent: s.welcomePopup?.secondPercent ?? 10 },
    seo: { title: s.seo?.title ?? { es: "", en: "" }, description: s.seo?.description ?? { es: "", en: "" }, ogImage: s.seo?.ogImage ?? "" },
  };
  return <SettingsForm initial={initial} cardProviderConfigured={Boolean(process.env.PAYMENT_PROVIDER && process.env.PAYMENT_API_KEY)} />;
}
