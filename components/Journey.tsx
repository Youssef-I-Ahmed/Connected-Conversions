"use client";
import { useEffect, useRef } from "react";
import type { Copy } from "@/i18n/en";

/** Services, on Home and on their own page: the six services as stops on the logo's own road. The markup is a plain list; lib/journey draws the road
    beside it and shows one service at a time. Without 3D, or with reduced motion, the list is all there is.
    page: the section is the whole page, so it also takes care of the one-scroll-one-service itself (on Home the hero does). */
export function Journey({ t, page: whole = false }: { t: Copy["services"]; page?: boolean }) {
  const [Title, Name, Areas] = whole ? (["h1", "h2", "h3"] as const) : (["h2", "h3", "h4"] as const);
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const page = new AbortController();
    const plain = () => { page.abort(); el.classList.add("is-plain"); };
    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      near.disconnect();
      Promise.all([import("@/lib/journey/journey"), whole ? import("@/lib/journey/page") : null])
        .then(([{ createJourney }, own]) => {
          if (page.signal.aborted) return;
          if (!createJourney(el, page.signal, plain)) return plain();
          el.classList.add("is-ready");
          own?.pageJourney(el, page.signal);
        })
        .catch((error) => { console.error(error); plain(); });
    };
    // built while the hero is being read, or at once if the reader is quicker
    const near = new IntersectionObserver((all) => { if (all.some((e) => e.isIntersecting)) start(); }, { rootMargin: "100% 0px" });
    near.observe(el);
    const early = setTimeout(start, 3500);
    return () => { page.abort(); clearTimeout(early); near.disconnect(); };
  }, [whole]);

  return (
    <section className={whole ? "journey is-page" : "journey"} ref={root} data-dark>
      <div className="journey-stage">
        <canvas aria-hidden="true" />
        <Title className="title" data-type><span className="line">{t.title}</span></Title>
        <div className="journey-stops">
          {t.items.map((s, i) => (
            <article className={i ? "journey-stop" : "journey-stop on"} key={s.title}>
              <Name className="service-name">{s.title}</Name>
              <p>{s.text}</p>
              <Areas className="service-areas">{t.areas}</Areas>
              <ul>{s.areas.map((a) => <li key={a}>{a}</li>)}</ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
