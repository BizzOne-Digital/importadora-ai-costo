"use client";
import Link from "next/link";
import { User, Heart, ShoppingCart } from "lucide-react";
import { useT } from "@/components/providers/I18nProvider";
import { useStore } from "@/components/providers/StoreProvider";
import { LanguageSwitch } from "./LanguageSwitch";

export function HeaderActions({ user }: { user: { name: string } | null }) {
  const { m } = useT();
  const { cartCount, wishlist, ready } = useStore();
  const first = user?.name.split(" ")[0];
  return (
    <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2 md:ml-0 xl:gap-3">
      <Link href={user ? "/account" : "/login"} className="hidden items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-white/10 sm:flex">
        <User className="size-7" strokeWidth={1.6} aria-hidden />
        <span className="hidden text-[13px] leading-tight xl:block">
          <span className="block font-semibold">{m.header.account}</span>
          <span className="block text-white/80">{first ?? m.header.signIn}</span>
        </span>
      </Link>
      <Link href="/wishlist" className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-white/10" aria-label={`${m.header.favorites} (${wishlist.length})`}>
        <span className="relative">
          <Heart className="size-6 sm:size-7" strokeWidth={1.6} aria-hidden />
          {ready && wishlist.length > 0 && (
            <span className="absolute -right-1.5 -top-1 grid min-w-4 place-items-center rounded-full bg-gold px-1 text-[10px] font-bold text-navy xl:hidden">{wishlist.length}</span>
          )}
        </span>
        <span className="hidden text-[13px] leading-tight xl:block">
          <span className="block font-semibold">{m.header.favorites}</span>
          <span className="block text-white/80">({ready ? wishlist.length : 0})</span>
        </span>
      </Link>
      <Link href="/cart" className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-white/10" aria-label={`${m.header.cart} (${cartCount})`}>
        <span className="relative">
          <ShoppingCart className="size-6 sm:size-7" strokeWidth={1.6} aria-hidden />
          <span className="absolute -right-2 -top-1.5 grid min-w-[18px] place-items-center rounded-full bg-promo px-1 text-[11px] font-bold text-white" aria-live="polite">
            {ready ? cartCount : 0}
          </span>
        </span>
        <span className="hidden text-[13px] leading-tight xl:block">
          <span className="block font-semibold">{m.header.cart}</span>
          <span className="block text-white/80">({ready ? cartCount : 0})</span>
        </span>
      </Link>
      <LanguageSwitch className="hidden sm:flex" />
    </div>
  );
}
