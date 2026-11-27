import Image from "next/image";

/**
 * Brand logo: Ecuador flag · "IMPORTADORA AL COSTO" name · Ambato flag.
 * `className` sets the overall height (e.g. "h-12"); widths follow the height.
 * `src` optionally replaces the name image (admin-uploaded logo).
 */
export function Logo({ src, className = "h-12", priority, flagRing = "ring-white/40" }: { src?: string; className?: string; priority?: boolean; flagRing?: string }) {
  const name = src || "/images/brand/logo-temp.svg";
  return (
    <span className={`flex items-center gap-[4%] ${className}`} role="img" aria-label="Importadora Al Costo — Ecuador · Ambato">
      <Flag src="/images/brand/flag-ecuador.png" priority={priority} ring={flagRing} />
      <span className="relative block aspect-[3/1] h-full shrink-0">
        <Image src={name} alt="" fill priority={priority} sizes="300px" className="object-contain" unoptimized={name.endsWith(".svg")} />
      </span>
      <Flag src="/images/brand/flag-ambato.png" priority={priority} ring={flagRing} />
    </span>
  );
}

function Flag({ src, priority, ring }: { src: string; priority?: boolean; ring: string }) {
  return (
    <span className={`relative block aspect-[3/2] h-[58%] shrink-0 overflow-hidden rounded-[3px] shadow-sm ring-1 ${ring}`}>
      <Image src={src} alt="" fill priority={priority} sizes="80px" className="object-cover" />
    </span>
  );
}
