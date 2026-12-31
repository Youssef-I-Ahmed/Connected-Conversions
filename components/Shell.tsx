import type { ReactNode } from "react";
import type { Metadata } from "next";
import { fontVars } from "@/lib/fonts";
import { motion } from "@/lib/motion-config";
import { copy, type Lang } from "@/lib/site";
import "@/app/globals.css";
import "@/app/header.css";
import "@/app/pages.css";
import "@/app/form-alert.css";
import "@/app/hero.css";
import "@/app/journey.css";
import "@/app/why.css";
import "@/app/city.css";
import "@/app/place.css";
import "@/app/ring.css";
import "@/app/film.css";
import "@/app/footer.css";
import "@/app/fingers.css";
import "@/app/cursor.css";
import "@/app/caps.css";

// Runs before the first paint, so elements that animate in never flash.
// hero-wait: Home opens in the hero's dark room until components/Hero.tsx has the 3D ready, six seconds at most.
const wait = motion.heroScroll ? "if(/^\\/(ar\\/?)?$/.test(location.pathname)){c.add('hero-wait');setTimeout(()=>c.contains('hero-on')||c.remove('hero-wait'),6000)}" : "";
// The fingers (components/Fingers.tsx) cover the screen from the first paint: in already after a change of language, else as the preloader. Without the rest of the scripts they go after nine seconds.
const fingers = motion.preloader || motion.pageFingers ? `let f='${motion.preloader ? "load" : ""}';try{f=sessionStorage.getItem('fingers')||f;sessionStorage.removeItem('fingers')}catch{}if(f){c.add('fingers-'+f);setTimeout(()=>c.contains('fingers-move')||c.remove('fingers-load','fingers-held'),9000)}` : "";
// A refresh starts at the top (switch: topOnReload); back and forward still find the page where it was left: from the first click on, the way to another page.
const top = motion.topOnReload ? "if((performance.getEntriesByType('navigation')[0]||{}).type==='reload'){history.scrollRestoration='manual';addEventListener('load',()=>scrollTo(0,0),{once:true});addEventListener('click',()=>{history.scrollRestoration='auto'},{capture:true,once:true})}" : "";
const early = `${top}if(!matchMedia('(prefers-reduced-motion: reduce)').matches){const c=document.documentElement.classList;c.add('moves');${wait}${fingers}}`;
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
