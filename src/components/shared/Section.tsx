import Link from "next/link";
import { ChevronRight } from "lucide-react";

export function Section({ title, icon, href, linkLabel, children, className = "" }: {
  title: string; icon?: React.ReactNode; href?: string; linkLabel?: string; children: React.ReactNode; className?: string;
}) {
  return (
    <section className={`mx-auto max-w-[1440px] px-3 py-8 sm:px-5 sm:py-10 ${className}`} data-reveal>
      <div className="mb-5 flex items-end justify-between gap-4">
        <h2 className="flex items-center gap-2 font-display text-xl font-extrabold text-ink sm:text-2xl">{icon}{title}</h2>
        {href && (
          <Link href={href} className="flex shrink-0 items-center gap-1 text-sm font-bold text-navy-700 hover:underline">
            {linkLabel}<ChevronRight className="size-4" aria-hidden />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

export function Container({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`mx-auto max-w-[1440px] px-3 sm:px-5 ${className}`}>{children}</div>;
}
