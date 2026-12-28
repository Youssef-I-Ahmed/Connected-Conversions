"use client";
import type { CSSProperties } from "react";
import type { Copy } from "@/i18n/en";
import { motion } from "@/lib/motion-config";
import { COMPANIES } from "@/lib/site";
import { useStage } from "./useStage";

const OURS = COMPANIES.findIndex((c) => c.id === "conversions"),
  // Connected Identity: a brighter sleeve with a dark mark on it, and a darker gold for its words, which must be readable
  sleeve = (id: string, color: string) => (id === "identity" ? { color: "#d9ab3b", ink: "#491017" } : { color, ink: "#ffffff" }),
  inWords = (id: string, color: string) => (id === "identity" ? "#86600d" : color);

/** clicks: the dots, the arms and a swipe to the side also take the visitor to a company. The scroll always does. */
const stage = (clicks: boolean) => async (el: HTMLElement, signal: AbortSignal, plain: () => void) => {
  const [{ createRing, scrolled, resting }, { startPaging }] = await Promise.all([import("@/lib/subsidiaries/ring"), import("@/lib/hero/paging")]);
  if (signal.aborted) return false;
  const items = [...el.querySelectorAll<HTMLElement>(".ring-company")], dots = [...el.querySelectorAll<HTMLElement>(".ring-dots > *")];
  let now = -1, going = -1; // going: picked, and the page is on its way there
  const show = (i: number) => {
    if (i === now) return;
    now = i;
    items.forEach((item, k) => item.classList.toggle("on", k === i));
    dots.forEach((dot, k) => { dot.classList.toggle("on", k === i); if (clicks) dot.setAttribute("aria-pressed", String(k === i)); });
  };
  const follow = () => {
    const i = Math.min(items.length - 1, Math.max(0, Math.round(scrolled(el, items.length).company)));
    if (going < 0) show(i);
    else if (i === going) going = -1;
  };
  follow();
  let pick: ((i: number) => void) | null = null;
  const stands = await createRing(el, COMPANIES.map(({ id, color }) => ({ id, ...sleeve(id, color) })), { picked: () => now, pick: clicks ? (i) => pick?.(i) : null, signal, lost: plain });
  if (!stands || signal.aborted) return false;

  const stops = startPaging(el.closest("main")!, signal);
  stops.add(() => resting(el, items.length));
  addEventListener("scroll", follow, { passive: true, signal });
  if (clicks) {
    // the way to a company passes the others: they are not shown
    pick = (i) => {
      const place = resting(el, items.length)[i + 1];
      if (!place) return;
      going = i;
      show(i);
      stops.go(place.y, el.classList.contains("is-open") ? 0.9 : 2.2, !el.classList.contains("is-open"));
    };
    (["wheel", "touchstart", "keydown"] as const).forEach((type) => addEventListener(type, () => { going = -1; }, { passive: true, signal }));
    dots.forEach((dot, i) => dot.addEventListener("click", () => pick!(i), { signal }));
  }
  return true;
};
const byScroll = stage(false), byBoth = stage(true);

/** Subsidiaries: eight arms, one for each company, that take hold of each other and become one ring. First only the marks on the sleeves;
    then one scroll for each company, with its name. The markup is a plain page with the eight logos; lib/subsidiaries draws the arms.
    Without 3D, or with reduced motion, the page is all there is. */
export function SubsidiariesRing({ t }: { t: Copy["subsidiaries"] }) {
  const clicks: boolean = motion.ringClicks, root = useStage(clicks ? byBoth : byScroll);
  return (
    <section className="ring" ref={root}>
      <div className="ring-stage">
        <canvas aria-hidden="true" />
        <h1 className="ring-title">{t.title}</h1>
        <div className="ring-words">
          <p className="ring-label" aria-hidden="true">{t.title}</p>
          <ul className="ring-list">
            {COMPANIES.map(({ id, name, color, url }, i) => {
              const [group, own] = name.split(" ");
              return (
                <li key={id} className={i ? "ring-company" : "ring-company on"} style={{ "--c": inWords(id, color) } as CSSProperties}>
                  <img src={`/assets/companies/${id}.svg`} alt="" loading="lazy" />
                  <h2 lang="en" dir="ltr">{group} <b>{own}</b></h2>
                  <p>{t.does[id]}</p>
                  {url ? <a href={url} target="_blank" rel="noopener noreferrer" aria-label={`${t.visit}: ${name}`}>{t.visit}</a> : i === OURS && <span className="ring-here">{t.here}</span>}
                </li>
              );
            })}
          </ul>
          <div className="ring-dots" aria-hidden={clicks ? undefined : true}>
            {COMPANIES.map(({ id, name, color }, i) => {
              const style = { "--c": color } as CSSProperties, on = i ? undefined : "on";
              return clicks ? <button key={id} type="button" className={on} aria-label={name} aria-pressed={!i} style={style} /> : <i key={id} className={on} style={style} />;
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
