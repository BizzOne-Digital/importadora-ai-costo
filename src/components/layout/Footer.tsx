import Link from "next/link";
import { Mail, Phone, MapPin, Clock, CreditCard, QrCode } from "lucide-react";
import { getT } from "@/lib/i18n";
import { getSettings } from "@/services/site";
import { tr } from "@/lib/format";
import { SITE_DEFAULTS } from "@/config/site";
import { Logo } from "@/components/shared/Logo";
import { TikTokIcon, InstagramIcon, FacebookIcon } from "@/components/shared/BrandIcons";

export async function Footer() {
  const [{ locale, m }, s] = await Promise.all([getT(), getSettings()]);
  const social = [
    { href: s.social.tiktok, label: "TikTok", Icon: TikTokIcon },
    { href: s.social.instagram, label: "Instagram", Icon: InstagramIcon },
    { href: s.social.facebook, label: "Facebook", Icon: FacebookIcon },
  ].filter((x) => x.href); // hide missing links

  const quick = [
    { href: "/products", label: m.nav.products }, { href: "/brands", label: m.nav.brands }, { href: "/offers", label: m.nav.offers },
    { href: "/blogs", label: m.nav.blog }, { href: "/about", label: m.nav.about }, { href: "/faq", label: m.nav.faq }, { href: "/booking", label: m.nav.booking },
  ];
  const support = [
    { href: "/account", label: m.header.account }, { href: "/track-order", label: m.footer.track }, { href: "/shipping-policy", label: m.footer.shipping },
    { href: "/returns-policy", label: m.footer.returns }, { href: "/membership", label: m.nav.vip }, { href: "/contact", label: m.nav.contact },
  ];

  return (
    <footer className="navy-gradient mt-16 text-white/85">
      <div className="mx-auto grid max-w-[1440px] gap-10 px-5 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.3fr]">
        <div>
          <Logo src={s.logo} className="aspect-[3/2] w-[210px] overflow-hidden rounded-xl" sizes="210px" />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/75">{tr(SITE_DEFAULTS.about, locale).split(".")[0]}.</p>
          {social.length > 0 && (
            <div className="mt-5">
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-gold">{m.footer.followUs}</p>
              <div className="flex gap-2">
                {social.map(({ href, label, Icon }) => (
                  <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className="grid size-10 place-items-center rounded-full bg-white/10 transition hover:bg-gold hover:text-navy">
                    <Icon className="size-5" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
        <FooterCol title={m.footer.quickLinks} links={quick} />
        <FooterCol title={m.footer.support} links={support} />
        <div>
          <h2 className="mb-4 text-base font-extrabold text-white">{m.footer.contact}</h2>
          <ul className="space-y-3 text-sm">
            <li className="flex gap-2.5"><MapPin className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden />{s.contact.address}</li>
            <li className="flex gap-2.5"><Phone className="size-4 shrink-0 text-gold" aria-hidden /><a href={`tel:${s.contact.phone}`} className="hover:text-gold">{s.contact.phone}</a></li>
            <li className="flex gap-2.5"><Mail className="size-4 shrink-0 text-gold" aria-hidden /><a href={`mailto:${s.contact.email}`} className="break-all hover:text-gold">{s.contact.email}</a></li>
            <li className="flex gap-2.5"><Clock className="size-4 shrink-0 text-gold" aria-hidden />{tr(s.hours, locale)}</li>
          </ul>
          {(s.payments.cardEnabled || s.payments.qrEnabled) && (
            <div className="mt-5">
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-gold">{m.footer.payments}</p>
              <div className="flex flex-wrap gap-2 text-xs font-semibold">
                {s.payments.cardEnabled && <span className="flex items-center gap-1.5 rounded-md bg-white/10 px-2.5 py-1.5"><CreditCard className="size-4" aria-hidden />{m.home.benefits.card}</span>}
                {s.payments.qrEnabled && <span className="flex items-center gap-1.5 rounded-md bg-white/10 px-2.5 py-1.5"><QrCode className="size-4" aria-hidden />{m.home.benefits.qr}</span>}
              </div>
            </div>
          )}
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-5 py-5 text-xs text-white/60 md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} Importadora Al Costo. {m.footer.rights}</p>
          <nav className="flex flex-wrap gap-x-4 gap-y-1" aria-label="Legal">
            <Link href="/privacy-policy" className="hover:text-gold">{m.footer.privacy}</Link>
            <Link href="/terms-and-conditions" className="hover:text-gold">{m.footer.terms}</Link>
            <Link href="/shipping-policy" className="hover:text-gold">{m.footer.shipping}</Link>
            <Link href="/returns-policy" className="hover:text-gold">{m.footer.returns}</Link>
            <Link href="/membership-policy" className="hover:text-gold">{m.footer.membershipPolicy}</Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <div>
      <h2 className="mb-4 text-base font-extrabold text-white">{title}</h2>
      <ul className="space-y-2.5 text-sm">
        {links.map((l) => (<li key={l.href}><Link href={l.href} className="transition hover:text-gold">{l.label}</Link></li>))}
      </ul>
    </div>
  );
}
