import type { ReactNode } from "react";
import type { Metadata } from "next";
import { fontVars } from "@/lib/fonts";
import { motion } from "@/lib/motion-config";
import { copy, type Lang } from "@/lib/site";
import "@/app/globals.css";
import "@/app/header.css";
import "@/app/pages.css";
import "@/app/footer.css";
import "@/app/cursor.css";

// Runs before the first paint, so elements that animate in never flash.
const early = "if(!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('moves')";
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
