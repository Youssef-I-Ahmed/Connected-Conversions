"use client";
import Link from "next/link";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { LOGO } from "@/lib/art";
import { fingerSlices } from "@/lib/finger-slices";
import { motion } from "@/lib/motion-config";
import { COMPANIES, copy, href, type Lang } from "@/lib/site";
import { Art } from "./Art";

// Sizes: docs/SITE-STANDARDS.md in connectedgroup-web, the sister companies' footer.
// Without a link an icon is shown but can't be clicked; fill in href to turn it on.
const SOCIAL: { name: string; href: string; icon: ReactNode }[] = [
  { name: "Instagram", href: "", icon: <g fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4.2" /><circle cx="17.2" cy="6.8" r=".6" fill="currentColor" /></g> },
  { name: "LinkedIn", href: "", icon: <path fill="currentColor" d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h4V21H3V9.75Zm6.5 0h3.8v1.6c.6-1 1.9-1.9 3.7-1.9 3.6 0 4.5 2.2 4.5 5.4V21h-4v-5.5c0-1.5-.3-2.7-1.9-2.7s-2.1 1.2-2.1 2.7V21h-4V9.75Z" /> },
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
    const stop = motion.footerWord && !matchMedia("(prefers-reduced-motion: reduce)").matches ? fingerSlices(el) : undefined;
    return () => { ro.disconnect(); removeEventListener("resize", fit); stop?.(); };
  }, []);

  const toTop = () => scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });

  return (
    <footer ref={root} className="ft">
      <div className="ft-top">
        <div>
          <div className="ft-id"><Art art={LOGO} className="logo-art" /><h2 lang="en" dir="ltr">Connected Conversions</h2></div>
          <p className="ft-tag">{t.tagline}</p>
          <a className="ft-group" href="https://www.connected.group" target="_blank" rel="noopener noreferrer">{t.group}<svg viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M3.5 8.5l5-5M4.5 3.5h4v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg></a>
          <div className="ft-social">
            {SOCIAL.map(({ name, href: to, icon }) => {
              const svg = <svg viewBox="0 0 24 24" aria-hidden="true">{icon}</svg>;
              return to ? <a key={name} href={to} aria-label={name} target="_blank" rel="noopener noreferrer">{svg}</a> : <span key={name} role="img" aria-label={name}>{svg}</span>;
            })}
          </div>
        </div>
        <div className="ft-col ft-companies">
          <h3>{t.companies}</h3>
          <ul lang="en">{COMPANIES.filter((c) => c.id !== "conversions").map((c) => <li key={c.id}><Link href={href(lang, "subsidiaries")} data-text={c.name} style={{ "--c": c.color } as CSSProperties}><span>{c.name}</span></Link></li>)}</ul>
        </div>
        <div className="ft-col">
          <h3>{t.support}</h3>
          <ul><li><Link href={href(lang, "connect")}>{copy[lang].nav.connect}</Link></li></ul>
        </div>
      </div>
      <div className="ft-bar"><span>© 2026 {copy[lang].siteName}. <span className="ft-rights">{t.rights}</span></span><button type="button" onClick={toTop}>{t.top} ↑</button></div>
      <div className="ft-word" aria-hidden="true" lang="en" dir="ltr"><p>CONNECTED CONVERSIONS</p><canvas /></div>
    </footer>
  );
}
