import type { ReactNode } from "react";
import type { Metadata } from "next";
import { fontVars } from "@/lib/fonts";
import { motion } from "@/lib/motion-config";
import { copy, type Lang } from "@/lib/site";
import "@/app/globals.css";
import "@/app/header.css";
import "@/app/pages.css";
import "@/app/hero.css";
import "@/app/journey.css";
import "@/app/why.css";
import "@/app/city.css";
import "@/app/place.css";
import "@/app/ring.css";
import "@/app/footer.css";
import "@/app/cursor.css";
import "@/app/caps.css";

// Runs before the first paint, so elements that animate in never flash.
// hero-wait: Home opens in the hero's dark room until components/Hero.tsx has the 3D ready, six seconds at most.
const wait = motion.heroScroll ? "if(/^\\/(ar\\/?)?$/.test(location.pathname)){c.add('hero-wait');setTimeout(()=>c.contains('hero-on')||c.remove('hero-wait'),6000)}" : "";
const early = `if(!matchMedia('(prefers-reduced-motion: reduce)').matches){const c=document.documentElement.classList;c.add('moves');${wait}}`;
const flags = Object.entries(motion).filter(([, on]) => on).map(([k]) => `fx-${k}`).join(" ");

export function Shell({ lang, children }: { lang: Lang; children: ReactNode }) {
  return (
    <html lang={lang} dir={lang === "ar" ? "rtl" : "ltr"} className={`${fontVars} ${flags}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: early }} /></head>
      <body>{children}</body>
    </html>
  );
}

export const siteMeta = (lang: Lang): Metadata => ({
  title: { default: copy[lang].siteName, template: `%s | ${copy[lang].siteName}` },
  description: copy[lang].description,
});
