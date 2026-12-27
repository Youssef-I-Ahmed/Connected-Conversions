"use client";
import { useEffect, useRef } from "react";
import type { Copy } from "@/i18n/en";

/** Services on Home: the six services as stops on the logo's own road. The markup is a plain list; lib/journey draws the road
    beside it and shows one service at a time. Without 3D, or with reduced motion, the list is all there is. */
export function Journey({ t }: { t: Copy["services"] }) {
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
      import("@/lib/journey/journey")
        .then(({ createJourney }) => { if (!page.signal.aborted && !createJourney(el, page.signal, plain)) plain(); })
        .catch((error) => { console.error(error); plain(); });
    };
    // built while the hero is being read, or at once if the reader is quicker
    const near = new IntersectionObserver((all) => { if (all.some((e) => e.isIntersecting)) start(); }, { rootMargin: "100% 0px" });
    near.observe(el);
    const early = setTimeout(start, 3500);
    return () => { page.abort(); clearTimeout(early); near.disconnect(); };
  }, []);

  return (
    <section className="journey" ref={root} data-dark>
      <div className="journey-stage">
        <canvas aria-hidden="true" />
        <h2 className="title" data-type><span className="line">{t.title}</span></h2>
        <div className="journey-stops">
          {t.items.map((s, i) => (
            <article className={i ? "journey-stop" : "journey-stop on"} key={s.title}>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
              <h4>{t.areas}</h4>
              <ul>{s.areas.map((a) => <li key={a}>{a}</li>)}</ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
