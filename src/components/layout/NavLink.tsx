"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLink({ href, exact, children }: { href: string; exact?: boolean; children: React.ReactNode }) {
  const path = usePathname();
  const active = exact ? path === href : path === href || path.startsWith(href + "/");
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`relative flex items-center gap-1.5 px-2 py-3 transition-colors hover:text-navy-700 after:absolute after:inset-x-1 after:-bottom-px after:h-[3px] after:rounded-full after:bg-gold after:transition-transform ${
        active ? "text-navy after:scale-x-100" : "after:scale-x-0 hover:after:scale-x-100"
      }`}
    >
      {children}
    </Link>
  );
}
