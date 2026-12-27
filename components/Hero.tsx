"use client";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef } from "react";
import type { Copy } from "@/i18n/en";
import { motion } from "@/lib/motion-config";
import { href, type Lang } from "@/lib/site";

const useEarly = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Home hero. The markup is the plain hero; lib/hero draws the 3D emblem over it and makes it follow the scroll. */
export function Hero({ t, lang }: { t: Copy["hero"]; lang: Lang }) {
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);

  // Coming from another page: the dark room is there before the first paint. A full load has it from Shell's inline script.
  useEarly(() => {
    const root = document.documentElement;
    if (!motion.heroScroll || root.classList.contains("hero-wait") || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    root.classList.add("hero-wait");
    scrollTo(0, 0); // the story starts at its first scene, on the way back too
  }, []);

  useEffect(() => {
    if (!motion.heroScroll || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = document.documentElement;
    const page = new AbortController();
    let gone = false;
    const ready = () => root.classList.remove("hero-wait");
    const late = setTimeout(ready, 6000); // a slow line gets the plain hero until the 3D is here
    import("@/lib/hero")
      .then(({ startHome }) => {
        if (!page.signal.aborted) startHome(track.current!, stage.current!, page.signal);
      })
      .catch((error) => {
        console.error(error);
        page.abort(); // back to the plain hero
      })
      .finally(() => {
        if (gone) return;
        clearTimeout(late);
        ready();
      });
    return () => {
      gone = true;
      page.abort();
      clearTimeout(late);
      ready();
    };
  }, []);

  return (
    <div className="hero-track" ref={track}>
      <section className="hero">
        <picture>
          {/* the same photo with more sky and more ground, for screens that stand upright */}
          <source media="(max-width: 1100px) and (max-aspect-ratio: 1/1)" srcSet="/assets/hero-building-tall.webp" width={1290} height={3000} />
          <img className="hero-img" src="/assets/hero-building.webp" alt="" width={2408} height={1344} fetchPriority="high" />
        </picture>
        <div className="hero-stage" ref={stage} aria-hidden="true" />
        <div className="hero-copy">
          <h1>{t.title.map((l) => <span className="line" key={l}>{l}</span>)}</h1>
          <p className="hero-sub">{t.sub.map((l) => <span className="line" key={l}>{l}</span>)}</p>
          <Link className="btn" href={href(lang, "connect")}>{t.cta}</Link>
        </div>
      </section>
    </div>
  );
}
