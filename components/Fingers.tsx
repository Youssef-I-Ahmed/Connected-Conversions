"use client";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { LOGO } from "@/lib/art";
import { isReady, sweep } from "@/lib/fingers";
import { motion } from "@/lib/motion-config";
import { copy, href, PAGES, type Lang } from "@/lib/site";
import { Art } from "./Art";

const nameOf = (path: string, lang: Lang) => {
  const page = PAGES.find((p) => href(lang, p) === (path.replace(/\/$/, "") || "/"));
  return page && copy[lang].nav[page];
};

/** The four fingers of the logo's hand, over the whole screen: the preloader, where each one comes in for a part that has really loaded,
    and the way from page to page, where they bring the name of the next one. lib/fingers moves them, app/fingers.css draws them.
    With reduced motion, or without scripts, there is nothing of it. */
export function Fingers({ lang }: { lang: Lang }) {
  const root = useRef<HTMLDivElement>(null), path = usePathname(), router = useRouter();
  const [target, setTarget] = useState<string | null>(null); // the name on its way in
  const hand = useRef<ReturnType<typeof sweep> | null>(null);
  const arrived = useRef<(() => void) | null>(null);

  // the page behind the fingers is the new one now
  useEffect(() => { arrived.current?.(); }, [path]);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const page = new AbortController(), { signal } = page, html = document.documentElement;
    const move = (hand.current = sweep(root.current!, signal));
    if (html.classList.contains("fingers-held")) move.open(() => isReady(), 3500); // from the other language: they are already in
    else if (html.classList.contains("fingers-load")) move.load();
    if (!motion.pageFingers) return () => page.abort();

    // before React sees the click: Link would leave at once
    addEventListener("click", (e) => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element).closest?.<HTMLAnchorElement>("a[href]");
      if (!link || link.target || link.hasAttribute("download") || link.origin !== location.origin || link.pathname === location.pathname) return;
      const other: Lang = lang === "en" ? "ar" : "en", here = nameOf(link.pathname, lang), there = nameOf(link.pathname, other);
      if (!here && !there) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (move.busy()) return;
      const to = link.pathname + link.search + link.hash;
      setTarget(here ?? there!);
      if (here) router.prefetch(to);
      move.close().then(() => {
        if (signal.aborted) return;
        if (!here) { // the other language is another <html>: a full load, that starts with the fingers in
          try { sessionStorage.setItem("fingers", "held"); } catch { /* then it starts with the preloader */ }
          location.assign(to);
          return;
        }
        const there = new Promise<void>((done) => { arrived.current = done; });
        router.push(to);
        there.then(() => { arrived.current = null; });
        move.open(() => !arrived.current && isReady(), 5000);
      });
    }, { capture: true, signal });
    // back from the other language: the browser may have kept this page as it was left, covered
    addEventListener("pageshow", (e) => { if (e.persisted) move.clear(); }, { signal });
    return () => page.abort();
  }, [lang, router]);

  const word = target ?? nameOf(path, lang);
  return (
    <div className="fingers" ref={root} aria-hidden="true">
      {/* the paper under each finger first, then the four fingers */}
      {["fingers-paper", "fingers-one"].flatMap((kind) => [0, 1, 2, 3].map((i) => (
        <div className={`fingers-bar ${kind}`} style={{ "--i": i } as CSSProperties} key={kind + i}><div className="fingers-in">
          <Art art={LOGO} className="fingers-logo" />
          <span className="fingers-word" lang={word && /[a-z]/i.test(word) ? "en" : "ar"}>{word}</span>
        </div></div>
      )))}
    </div>
  );
}
