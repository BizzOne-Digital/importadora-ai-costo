import { redirect } from "next/navigation";
import Link from "next/link";
import { LayoutDashboard, Package, MapPin, User, Crown, Heart } from "lucide-react";
import { getSessionUser } from "@/lib/auth";
import { getT, fmt } from "@/lib/i18n";
import { LogoutButton } from "@/components/forms/AuthForms";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const [user, { m }] = await Promise.all([getSessionUser(), getT()]);
  if (!user) redirect("/login?next=/account");
  const links = [
    { href: "/account", label: m.account.title, Icon: LayoutDashboard },
    { href: "/account/orders", label: m.account.orders, Icon: Package },
    { href: "/account/addresses", label: m.account.addresses, Icon: MapPin },
    { href: "/account/profile", label: m.account.profile, Icon: User },
    { href: "/account/membership", label: m.account.membership, Icon: Crown },
    { href: "/wishlist", label: m.account.wishlist, Icon: Heart },
  ];
  return (
    <div className="mx-auto grid max-w-[1200px] gap-6 px-3 py-8 sm:px-5 lg:grid-cols-[240px_1fr]">
      <aside className="h-fit rounded-2xl border border-line bg-white p-4 shadow-card">
        <p className="px-2 pb-3 font-display font-extrabold text-navy">{fmt(m.account.welcome, { name: user.name.split(" ")[0] })}</p>
        <nav className="no-scrollbar flex gap-1 overflow-x-auto lg:flex-col">
          {links.map(({ href, label, Icon }) => (
            <Link key={href} href={href} className="flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold hover:bg-soft">
              <Icon className="size-4 text-navy" aria-hidden />{label}
            </Link>
          ))}
        </nav>
        <LogoutButton className="mt-3 w-full rounded-lg px-3 py-2 text-left text-sm font-semibold text-promo hover:bg-promo/5" />
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
