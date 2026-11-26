"use client";
import { useEffect, useState } from "react";
import Image from "next/image";

const KEY = "iac_splash_seen";
const MIN_MS = 1200; // keep the brand visible long enough to read
const MAX_MS = 3500; // never block the page longer than this

/**
 * Brand splash shown while the page loads (once per browser session).
 * Server-rendered so it appears immediately; an inline script hides it before
 * paint on later navigations in the same session. Respects reduced motion.
 */
export function SplashScreen() {
  const [phase, setPhase] = useState<"show" | "fade" | "gone">("show");

  useEffect(() => {
    if (document.documentElement.dataset.splash === "seen") {
      const t = setTimeout(() => setPhase("gone"), 0);
      return () => clearTimeout(t);
    }
    const start = performance.now();
    let done = false;
    const hide = () => {
      if (done) return;
      done = true;
      try { sessionStorage.setItem(KEY, "1"); } catch {}
      const wait = Math.max(0, MIN_MS - (performance.now() - start));
      setTimeout(() => {
        setPhase("fade");
        setTimeout(() => setPhase("gone"), 500);
      }, wait);
    };
    if (document.readyState === "complete") hide();
    else window.addEventListener("load", hide, { once: true });
    const cap = setTimeout(hide, MAX_MS);
    return () => { window.removeEventListener("load", hide); clearTimeout(cap); };
  }, []);

  if (phase === "gone") return null;
  return (
    <>
      <style>{`html[data-splash="seen"] #iac-splash{display:none!important}#iac-splash{animation:iac-splash-out .5s ease 4s forwards}@keyframes iac-splash-out{to{opacity:0;visibility:hidden;pointer-events:none}}`}</style>
      <script
        // runs before paint: skip the splash for the rest of the session
        dangerouslySetInnerHTML={{ __html: `try{if(sessionStorage.getItem("${KEY}"))document.documentElement.dataset.splash="seen"}catch(e){}` }}
      />
      <div
        id="iac-splash"
        role="status"
        aria-label="Importadora Al Costo"
        className={`fixed inset-0 z-[100] flex items-center justify-center bg-cream p-6 transition-opacity duration-500 motion-reduce:transition-none ${phase === "fade" ? "pointer-events-none opacity-0" : "opacity-100"}`}
      >
        <div className="w-full max-w-[640px] animate-fade-up">
          <Image
            src="/images/brand/logo-splash.jpg"
            alt="Importadora Al Costo — Calidad, Variedad y los Mejores Precios"
            width={1536}
            height={1024}
            priority
            sizes="(max-width: 700px) 92vw, 640px"
            className="h-auto w-full rounded-2xl shadow-lift"
          />
          <div className="mx-auto mt-6 h-1.5 w-40 overflow-hidden rounded-full bg-navy/10" aria-hidden>
            <div className="h-full w-1/2 animate-[splash-bar_1.1s_ease-in-out_infinite] rounded-full bg-gradient-to-r from-gold via-navy to-promo" />
          </div>
        </div>
      </div>
    </>
  );
}
