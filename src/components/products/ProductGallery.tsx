"use client";
import { useState } from "react";
import Image from "next/image";

/** Gallery with thumbnails and hover zoom (desktop) — keyboard accessible. */
export function ProductGallery({ images, alt }: { images: string[]; alt: string }) {
  const list = images.length ? images : ["/images/placeholders/product.svg"];
  const [i, setI] = useState(0);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  return (
    <div className="flex flex-col-reverse gap-3 sm:flex-row">
      {list.length > 1 && (
        <ul className="no-scrollbar flex gap-2 overflow-x-auto sm:max-h-[560px] sm:flex-col sm:overflow-y-auto">
          {list.map((src, k) => (
            <li key={src + k}>
              <button type="button" onClick={() => setI(k)} aria-label={`${alt} ${k + 1}`} aria-current={i === k}
                className={`relative block size-16 overflow-hidden rounded-lg border-2 bg-soft sm:size-20 ${i === k ? "border-navy" : "border-transparent hover:border-line"}`}>
                <Image src={src} alt="" fill sizes="80px" className="object-contain p-1" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div
        className="relative aspect-square flex-1 cursor-zoom-in overflow-hidden rounded-2xl border border-line bg-soft"
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
        }}
        onMouseLeave={() => setZoom(null)}
      >
        <Image
          src={list[i]}
          alt={alt}
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 50vw"
          className="object-contain p-4 transition-transform duration-200"
          style={zoom ? { transform: "scale(1.9)", transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
        />
      </div>
    </div>
  );
}
