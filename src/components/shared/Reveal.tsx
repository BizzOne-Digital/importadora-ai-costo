"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

/** Lightweight scroll-reveal for any element with [data-reveal]. Content stays visible without JS. */
export function Reveal() {
  const path = usePathname();
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const els = document.querySelectorAll<HTMLElement>("[data-reveal]:not(.is-visible)");
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-visible"); io.unobserve(e.target); } }),
      { rootMargin: "0px 0px -8% 0px", threshold: 0.05 },
    );
    // mark elements already on screen as visible first to avoid flashing
    els.forEach((el) => { if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add("is-visible"); else io.observe(el); });
    document.documentElement.classList.add("reveal-ready");
    return () => io.disconnect();
  }, [path]);
  return null;
}
