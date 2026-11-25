import Image from "next/image";

/**
 * Brand logo. Uses the admin-uploaded logo when set, otherwise /images/brand/logo.png
 * (client file) if present, otherwise a temporary SVG wordmark.
 */
export function Logo({ src, className, priority, sizes = "200px" }: { src?: string; className?: string; priority?: boolean; sizes?: string }) {
  const url = src || "/images/brand/logo-temp.svg";
  return (
    <span className={`relative block ${className ?? ""}`}>
      <Image src={url} alt="Importadora Al Costo" fill sizes={sizes} priority={priority} className="object-contain" unoptimized={url.endsWith(".svg")} />
    </span>
  );
}
