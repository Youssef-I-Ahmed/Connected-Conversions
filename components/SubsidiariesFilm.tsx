"use client";
import type { CSSProperties } from "react";
import type { Copy } from "@/i18n/en";
import { motion } from "@/lib/motion-config";
import { STORY } from "@/lib/subsidiaries/film/story";
import { COMPANIES } from "@/lib/site";
import { useStage } from "./useStage";

/** the companies in the order of the deal */
const CAST = STORY.map((part) => ({ ...COMPANIES.find((c) => c.id === part.id)!, ...part }));

// Connected Identity: a darker gold for words, which must be readable on white
const inWords = (id: string, color: string) => (id === "identity" ? "#86600d" : color);

/** One scroll, one company. With a mouse the dots and a swipe to the side also go to one. */
const stage = async (el: HTMLElement, signal: AbortSignal, plain: () => void) => {
  const [{ createFilm }, { scrolled, resting }, { startPaging }] = await Promise.all([import("@/lib/subsidiaries/film/film"), import("@/lib/subsidiaries/ring"), import("@/lib/hero/paging")]);
  if (signal.aborted) return false;
  const items = [...el.querySelectorAll<HTMLElement>(".ring-company")], dots = [...el.querySelectorAll<HTMLElement>(".ring-dots > *")];
  let now = -1, going = -1; // going: picked, and the page is on its way there
  const show = (i: number) => {
    if (i === now) return;
    now = i;
    items.forEach((item, k) => item.classList.toggle("on", k === i));
    dots.forEach((dot, k) => { dot.classList.toggle("on", k === i); dot.setAttribute("aria-pressed", String(k === i)); });
  };
  const follow = () => {
    const i = Math.min(items.length - 1, Math.max(0, Math.round(scrolled(el, items.length).company)));
    if (going < 0) show(i);
    else if (i === going) going = -1;
  };
  follow();
  let go: ((i: number) => void) | null = null;
  const stands = await createFilm(el, { companies: CAST.map(({ id, color, kind }) => ({ id, color, kind })), picked: () => now, pick: (i) => go?.(i), signal, lost: plain });
  if (!stands || signal.aborted) return false;

  const stops = startPaging(el.closest("main")!, signal);
  // the camera has its own time: the page only has to get to the first company, by wheel or finger, before it does
  stops.add(() => resting(el, items.length).map((stop, i) => (i === 1 ? { ...stop, t: 1.2, swipe: 1.2 } : i ? { ...stop, t: 0.8 } : stop)));
  stops.oneByOne(() => el.classList.contains("is-moving")); // every company is shown before the next
  addEventListener("scroll", follow, { passive: true, signal });
  go = (i) => { // the way to a company passes the others: they are not shown
    const place = resting(el, items.length)[i + 1], open = el.classList.contains("is-open");
    if (!place) return;
    going = i;
    show(i);
    stops.go(place.y, open ? 0.8 : 1.2, !open);
  };
  (["wheel", "touchstart", "keydown"] as const).forEach((type) => addEventListener(type, () => { going = -1; }, { passive: true, signal }));
  if (motion.touchClicks || !matchMedia("(hover: none)").matches) dots.forEach((dot, i) => dot.addEventListener("click", () => go!(i), { signal }));
  else dots.forEach((dot) => { (dot as HTMLButtonElement).disabled = true; }); // there they only show where the film is
  return true;
};

/** Subsidiaries as a film: the way to a deal in one office, where every thing belongs to a company. The markup is a plain page with the eight logos;
    lib/subsidiaries/film draws the film. Without 3D, or with reduced motion, the page is all there is. */
export function SubsidiariesFilm({ t }: { t: Copy["subsidiaries"] }) {
  const root = useStage(stage);
  return (
    <section className="ring film" ref={root}>
      <div className="ring-stage">
        <canvas aria-hidden="true" />
        <h1 className="ring-title">{t.title}</h1>
        <div className="ring-words">
          <ul className="ring-list">
            {CAST.map(({ id, name, color, url }, i) => {
              const [group, own] = name.split(" ");
              return (
                <li key={id} className={i ? "ring-company" : "ring-company on"} style={{ "--c": inWords(id, color) } as CSSProperties}>
                  <img src={`/assets/companies/${id}.svg`} alt="" loading="lazy" />
                  <h2 lang="en" dir="ltr">{group} <b>{own}</b></h2>
                  <p>{t.does[id]}</p>
                  {url ? <a href={url} target="_blank" rel="noopener noreferrer" aria-label={`${t.visit}: ${name}`}>{t.visit}</a> : id === "conversions" && <span className="ring-here">{t.here}</span>}
                </li>
              );
            })}
          </ul>
          <div className="ring-dots">
            {CAST.map(({ id, name, color }, i) => <button key={id} type="button" className={i ? undefined : "on"} aria-label={name} aria-pressed={!i} style={{ "--c": color } as CSSProperties} />)}
          </div>
        </div>
      </div>
    </section>
  );
}
