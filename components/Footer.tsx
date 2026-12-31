"use client";
import Link from "next/link";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { LOGO } from "@/lib/art";
import { logoLetters } from "@/lib/logo-letters";
import { motion } from "@/lib/motion-config";
import { COMPANIES, copy, href, type Lang } from "@/lib/site";
import { Art } from "./Art";

// Sizes: docs/SITE-STANDARDS.md in connectedgroup-web, the sister companies' footer.
// Without a link an icon is shown but can't be clicked; fill in href to turn it on.
const SOCIAL: { name: string; href: string; box?: number; icon: ReactNode }[] = [
  { name: "Instagram", href: "", box: 24.52, icon: <path fill="currentColor" d="M12.26 2.21C15.53 2.21 15.92 2.22 17.21 2.28C20.54 2.43 22.09 4.00 22.24 7.30C22.30 8.60 22.31 8.98 22.31 12.26C22.31 15.53 22.30 15.92 22.24 17.21C22.09 20.51 20.54 22.09 17.21 22.24C15.92 22.30 15.53 22.31 12.26 22.31C8.98 22.31 8.60 22.30 7.30 22.24C3.97 22.09 2.43 20.50 2.28 17.21C2.22 15.92 2.20 15.53 2.20 12.26C2.20 8.98 2.22 8.60 2.28 7.30C2.43 4.00 3.98 2.43 7.30 2.28C8.60 2.22 8.98 2.21 12.26 2.21ZM12.26 0C8.93 0 8.51 0.01 7.20 0.07C2.75 0.27 0.27 2.74 0.07 7.20C0.01 8.51 0 8.93 0 12.26C0 15.59 0.01 16.01 0.07 17.31C0.27 21.77 2.74 24.24 7.20 24.45C8.51 24.51 8.93 24.52 12.26 24.52C15.59 24.52 16.01 24.51 17.31 24.45C21.76 24.24 24.24 21.77 24.45 17.31C24.51 16.01 24.52 15.59 24.52 12.26C24.52 8.93 24.51 8.51 24.45 7.20C24.25 2.75 21.77 0.27 17.31 0.07C16.01 0.01 15.59 0 12.26 0ZM12.26 5.96C8.78 5.96 5.96 8.78 5.96 12.26C5.96 15.73 8.78 18.56 12.26 18.56C15.73 18.56 18.55 15.74 18.55 12.26C18.55 8.78 15.73 5.96 12.26 5.96ZM12.26 16.35C10.00 16.35 8.17 14.52 8.17 12.26C8.17 10.00 10.00 8.17 12.26 8.17C14.51 8.17 16.35 10.00 16.35 12.26C16.35 14.52 14.51 16.35 12.26 16.35ZM18.80 4.24C17.99 4.24 17.33 4.90 17.33 5.71C17.33 6.52 17.99 7.18 18.80 7.18C19.62 7.18 20.27 6.52 20.27 5.71C20.27 4.90 19.62 4.24 18.80 4.24Z" /> },
  { name: "LinkedIn", href: "", box: 24.52, icon: <><path fill="currentColor" d="M24.52 3.06C24.52 1.37 23.15 0 21.45 0H3.06C1.37 0 0 1.37 0 3.06V21.45C0 23.15 1.37 24.52 3.06 24.52H21.45C23.15 24.52 24.52 23.15 24.52 21.45V3.06Z" /><path fill="var(--brown)" d="M7.03 8.55H2.92V20.91H7.03V8.55ZM5.00 2.59C3.60 2.59 2.68 3.52 2.68 4.73C2.68 5.92 3.57 6.86 4.95 6.86H4.97C6.41 6.86 7.30 5.92 7.30 4.73C7.27 3.52 6.41 2.59 5.00 2.59ZM17.11 8.26C14.93 8.26 13.95 9.46 13.41 10.30V8.55H9.30C9.35 9.71 9.30 20.91 9.30 20.91H13.41V14.01C13.41 13.64 13.43 13.27 13.54 13.01C13.84 12.27 14.52 11.50 15.65 11.50C17.14 11.50 17.73 12.64 17.73 14.30V20.91H21.84V13.82C21.84 10.03 19.81 8.26 17.11 8.26Z" /></> },
  { name: "Facebook", href: "", icon: <path fill="currentColor" d="M13.7 22v-8.5h2.9l.5-3.5h-3.4V7.8c0-1 .4-1.8 1.9-1.8h1.7V2.9c-.4-.1-1.4-.2-2.5-.2-2.7 0-4.6 1.6-4.6 4.7V10h-3v3.5h3V22h3.5Z" /> },
];

export function Footer({ lang }: { lang: Lang }) {
  const t = copy[lang].footer;
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current!;
    const fit = () => el.classList.toggle("is-tall", el.offsetHeight > innerHeight); // taller than the screen: no reveal
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    addEventListener("resize", fit);
    // the page's lower corners: square as long as they lie on the edge of the screen
    const main = el.parentElement!.querySelector<HTMLElement>(":scope > main");
    const lift = () => main?.style.setProperty("--lift", `${Math.round(Math.min(28, Math.max(0, innerHeight - main.getBoundingClientRect().bottom)))}px`);
    if (motion.footerReveal) { lift(); addEventListener("scroll", lift, { passive: true }); addEventListener("resize", lift); }
    const stop = motion.footerWord && !matchMedia("(prefers-reduced-motion: reduce)").matches ? logoLetters(el) : undefined;
    return () => { ro.disconnect(); removeEventListener("resize", fit); removeEventListener("scroll", lift); removeEventListener("resize", lift); stop?.(); };
  }, []);

  const toTop = () => scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });

  return (
    <footer ref={root} className="ft">
      <div className="ft-top">
        <div>
          <div className="ft-id"><Art art={LOGO} className="logo-art" /><h2 lang="en" dir="ltr">Connected Conversions</h2></div>
          <p className="ft-tag">{t.tagline}</p>
          <a className="ft-group" href="https://www.connected.group" target="_blank" rel="noopener noreferrer">{t.group}<svg viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M2.5 9.5l7-7M4 2.5h5.5V8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg></a>
          <div className="ft-social">
            {SOCIAL.map(({ name, href: to, box = 24, icon }) => {
              const svg = <svg viewBox={`0 0 ${box} ${box}`} aria-hidden="true">{icon}</svg>;
              return to ? <a key={name} href={to} aria-label={name} target="_blank" rel="noopener noreferrer">{svg}</a> : <span key={name} role="img" aria-label={name}>{svg}</span>;
            })}
          </div>
        </div>
        <div className="ft-col ft-companies">
          <h3>{t.companies}</h3>
          <ul lang="en">{COMPANIES.filter((c) => c.id !== "conversions").map((c) => <li key={c.id}><a href={c.url} target="_blank" rel="noopener noreferrer" data-text={c.name} style={{ "--c": c.color } as CSSProperties}><span>{c.name}</span></a></li>)}</ul>
        </div>
        <div className="ft-col">
          <h3>{t.support}</h3>
          <ul><li><Link href={href(lang, "connect")}>{copy[lang].nav.connect}</Link></li></ul>
        </div>
      </div>
      <div className="ft-bar"><span>© 2026 {copy[lang].siteName}. <span className="ft-rights">{t.rights}</span></span><button type="button" onClick={toTop}>{t.top}<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 13V3M3.5 7.5L8 3l4.5 4.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg></button></div>
      <div className="ft-word" aria-hidden="true" lang="en" dir="ltr"><p>CONNECTED CONVERSIONS</p><canvas /></div>
    </footer>
  );
}
