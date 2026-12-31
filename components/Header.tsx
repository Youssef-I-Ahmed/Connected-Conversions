"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { LOGO, TAB } from "@/lib/art";
import { menuRail } from "@/lib/menu-rail";
import { motion } from "@/lib/motion-config";
import { BARS, LINES, foldNav, iconMotion, playAgain, tapAway } from "@/lib/nav-fold";
import { copy, href, PAGES, type Lang, type Page } from "@/lib/site";
import { Art } from "./Art";

// The open hand from the left side of the emblem. Four slanted strokes uncover it, one finger after the other.
const HAND = `<svg viewBox="-2 -2 100 81" aria-hidden="true"><defs><mask id="hand-in" maskUnits="userSpaceOnUse" x="-10" y="-10" width="120" height="100"><g stroke="#fff" fill="none">${[
  "M-8 -8L40 88", "M4 -10L58 88", "M20 -10L76 88", "M38 -10L98 90",
].map((d, i) => `<path class="finger" style="--p:${i}" pathLength="1" d="${d}"/>`).join("")}</g></mask></defs><path mask="url(#hand-in)" d="${TAB.shapes[0].d}"/></svg>`;

export function Header({ lang, page }: { lang: Lang; page: Page }) {
  const t = copy[lang];
  const [open, setOpen] = useState(false);
  const head = useRef<HTMLElement>(null);

  // Past 140px: wide screens fold the header into one button; phones hide it on the way down and bring it back on the way up.
  useEffect(() => {
    const el = head.current!;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const stay = motion.navStays.includes(page), fold = motion.navFold && !stay ? foldNav({ host: el, nav: el.querySelector("nav")!, lang: el.querySelector<HTMLElement>(".lang-desk"), mark: { lines: LINES, bars: BARS, hand: HAND }[motion.foldMark] }) : null;
    let last = scrollY, raf = 0;
    const update = () => {
      raf = 0;
      const y = scrollY;
      el.toggleAttribute("data-solid", y > 140);
      el.toggleAttribute("data-moved", y > 12); // phones: the logo is only there at the top
      fold?.set(y > 140);
      const stays = !motion.navHide || stay || calm || y <= 140 || !!fold?.wide() || el.hasAttribute("data-menu");
      if (stays || y < last - 4) el.removeAttribute("data-away");
      else if (y > last + 4) el.setAttribute("data-away", "");
      // over a burgundy section the logo turns white; nothing is ever drawn behind it
      const logo = el.querySelector(".logo")!, r = logo.getBoundingClientRect();
      const x = r.left + r.width / 2, mid = (logo.parentElement as HTMLElement).offsetTop + r.height / 2;
      el.toggleAttribute("data-light", [...document.querySelectorAll("[data-dark]")].some((d) => {
        const b = d.getBoundingClientRect();
        return b.top <= mid && b.bottom > mid && b.left <= x && b.right > x;
      }));
      last = y;
    };
    const queue = () => { raf ||= requestAnimationFrame(update); };
    const show = () => el.removeAttribute("data-away");
    update();
    addEventListener("scroll", queue, { passive: true });
    addEventListener("resize", queue);
    el.addEventListener("focusin", show);
    return () => {
      cancelAnimationFrame(raf);
      fold?.stop();
      removeEventListener("scroll", queue);
      removeEventListener("resize", queue);
      el.removeEventListener("focusin", show);
    };
  }, [page]);

  useEffect(() => setOpen(false), [page]); // the menu stays while the fingers come over it

  useEffect(() => {
    const btn = head.current!.querySelector<HTMLElement>(".burger")!;
    if (motion.menuIcon) return playAgain(iconMotion(btn), () => btn.offsetWidth > 0 && btn.ariaExpanded !== "true");
  }, []);

  useEffect(() => {
    const nav = head.current!.querySelector("nav")!;
    if (motion.smallMenu && motion.menuRail) return menuRail({ card: nav, isOpen: () => nav.classList.contains("open"), every: motion.touchEvery });
  }, []);

  useEffect(() => {
    if (motion.smallMenu) return tapAway(() => head.current!.hasAttribute("data-menu"), ".header :is(a, button), .header nav", () => setOpen(false));
  }, []);

  useEffect(() => {
    if (!open) return;
    const wide = matchMedia("(min-width: 768px)");
    const close = () => setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && close();
    addEventListener("keydown", esc);
    wide.addEventListener("change", close);
    return () => { removeEventListener("keydown", esc); wide.removeEventListener("change", close); };
  }, [open]);

  const other = lang === "en" ? "ar" : "en";
  // a plain link: the other language is another <html>, so it needs a full load
  const langLink = (cls: string, label: string) => motion.langSwitch && <a className={`lang ${cls}`} href={href(other, page)} lang={other} hrefLang={other}>{label}</a>;

  return (
    <header ref={head} className={motion.smallMenu ? "header mini" : "header"} data-menu={open ? "" : undefined}>
      <Link className="home-link" href={href(lang, "home")} aria-label={t.a11y.home}><Art art={LOGO} className="logo logo-art" /></Link>
      <button className={motion.menuIcon ? "burger has-icon" : "burger"} type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="pages" aria-label={open ? t.a11y.closeMenu : t.a11y.openMenu}><span /><span /><span />{motion.menuIcon && <i dangerouslySetInnerHTML={{ __html: LINES }} />}</button>
      <nav id="pages" className={open ? "open" : undefined}>
        {PAGES.map((p, i) => <Link key={p} href={href(lang, p)} style={{ "--i": i } as CSSProperties} aria-current={p === page ? "page" : undefined} onClick={() => setOpen(false)}>{t.nav[p]}</Link>)}
        {!motion.smallMenu && langLink("lang-menu", t.a11y.language)}
      </nav>
      {langLink("lang-desk", lang === "en" ? "العربية" : "EN")}
      {motion.smallMenu && langLink("lang-mini", t.a11y.language)}
    </header>
  );
}
