"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, ShoppingBag, Package, Boxes, Tags, Award, Users, Crown, Ticket, Zap, CalendarDays, Home, Image as ImageIcon,
  FileText, Newspaper, HelpCircle, MessageSquareQuote, UserSquare2, Truck, CreditCard, Settings, Star, Inbox, Menu, X, ExternalLink, LogOut, Layers,
} from "lucide-react";

const NAV: { group: string; items: { href: string; label: string; Icon: typeof Home; admin?: boolean }[] }[] = [
  { group: "General", items: [{ href: "/admin", label: "Resumen", Icon: LayoutDashboard }, { href: "/admin/orders", label: "Pedidos", Icon: ShoppingBag }, { href: "/admin/leads", label: "Mensajes y leads", Icon: Inbox }] },
  { group: "Catálogo", items: [{ href: "/admin/content/products", label: "Productos", Icon: Package }, { href: "/admin/inventory", label: "Inventario", Icon: Boxes }, { href: "/admin/content/categories", label: "Categorías", Icon: Tags }, { href: "/admin/content/brands", label: "Marcas", Icon: Award }, { href: "/admin/reviews", label: "Opiniones", Icon: Star }] },
  { group: "Clientes", items: [{ href: "/admin/customers", label: "Clientes", Icon: Users }, { href: "/admin/membership", label: "Membresía VIP", Icon: Crown }, { href: "/admin/bookings", label: "Reservas", Icon: CalendarDays }] },
  { group: "Marketing", items: [{ href: "/admin/content/coupons", label: "Cupones", Icon: Ticket }, { href: "/admin/content/flash-sales", label: "Ofertas relámpago", Icon: Zap }, { href: "/admin/content/hero-slides", label: "Slider", Icon: Home }, { href: "/admin/content/banners", label: "Banners", Icon: Layers }] },
  { group: "Contenido", items: [{ href: "/admin/content/pages", label: "Páginas", Icon: FileText }, { href: "/admin/content/blog", label: "Blog", Icon: Newspaper }, { href: "/admin/content/faqs", label: "FAQ", Icon: HelpCircle }, { href: "/admin/content/testimonials", label: "Testimonios", Icon: MessageSquareQuote }, { href: "/admin/content/team", label: "Equipo", Icon: UserSquare2 }, { href: "/admin/media", label: "Medios", Icon: ImageIcon }] },
  { group: "Configuración", items: [{ href: "/admin/content/shipping", label: "Envíos", Icon: Truck }, { href: "/admin/payments", label: "Pagos", Icon: CreditCard, admin: true }, { href: "/admin/content/booking-types", label: "Tipos de reserva", Icon: CalendarDays }, { href: "/admin/settings", label: "Ajustes", Icon: Settings, admin: true }] },
];

export function AdminShell({ user, children }: { user: { name: string; role: string }; children: React.ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const active = (href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));
  const nav = (
    <nav className="space-y-5 px-3 py-4">
      {NAV.map((g) => (
        <div key={g.group}>
          <p className="px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-white/40">{g.group}</p>
          {g.items.filter((i) => !i.admin || user.role === "admin").map(({ href, label, Icon }) => (
            <Link key={href} href={href} onClick={() => setOpen(false)} aria-current={active(href) ? "page" : undefined}
              className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold transition ${active(href) ? "bg-gold text-navy" : "text-white/80 hover:bg-white/10 hover:text-white"}`}>
              <Icon className="size-4" aria-hidden />{label}
            </Link>
          ))}
        </div>
      ))}
    </nav>
  );
  return (
    <div className="min-h-dvh bg-soft">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 overflow-y-auto bg-navy text-white lg:block">
        <div className="border-b border-white/10 px-5 py-4 font-display text-lg font-extrabold"><span className="gold-text">Al Costo</span> · Admin</div>
        {nav}
      </aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 overflow-y-auto bg-navy text-white">
            <button onClick={() => setOpen(false)} className="m-3 grid size-9 place-items-center rounded-lg bg-white/10" aria-label="Cerrar"><X className="size-5" /></button>
            {nav}
          </aside>
        </div>
      )}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-white px-4">
          <button onClick={() => setOpen(true)} className="grid size-9 place-items-center rounded-lg hover:bg-soft lg:hidden" aria-label="Menú"><Menu className="size-5" /></button>
          <span className="text-sm text-muted">{user.name} · <span className="font-semibold text-navy">{user.role}</span></span>
          <Link href="/" target="_blank" className="ml-auto flex items-center gap-1 text-sm font-semibold text-navy hover:underline">Ver tienda <ExternalLink className="size-4" /></Link>
          <button onClick={async () => { await fetch("/api/auth/logout", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" }); location.href = "/login"; }} className="flex items-center gap-1 text-sm font-semibold text-promo"><LogOut className="size-4" />Salir</button>
        </header>
        <main className="mx-auto max-w-[1400px] p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
