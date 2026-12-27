"use client";
import type { CSSProperties } from "react";
import type { Copy } from "@/i18n/en";
import { COMPANIES } from "@/lib/site";
import { useStage } from "./useStage";

const STAY = 3200, // how long a company is shown before the next one comes, until the visitor picks one
  OURS = COMPANIES.findIndex((c) => c.id === "conversions"),
  // Connected Identity: a brighter sleeve with a dark mark on it, and a darker gold for its words, which must be readable
  sleeve = (id: string, color: string) => (id === "identity" ? { color: "#d9ab3b", ink: "#491017" } : { color, ink: "#ffffff" }),
  inWords = (id: string, color: string) => (id === "identity" ? "#86600d" : color);

const build = async (el: HTMLElement, signal: AbortSignal, plain: () => void) => {
  const [{ createRing }, { stageStops }, { startPaging }] = await Promise.all([import("@/lib/subsidiaries/ring"), import("@/lib/journey/stops"), import("@/lib/hero/paging")]);
  if (signal.aborted) return false;
  const items = [...el.querySelectorAll<HTMLElement>(".ring-company")], dots = [...el.querySelectorAll<HTMLButtonElement>(".ring-dots button")];
  let now = OURS, touched = false;
  const show = (i: number) => {
    now = i;
    items.forEach((item, k) => item.classList.toggle("on", k === i));
    dots.forEach((dot, k) => dot.setAttribute("aria-pressed", String(k === i)));
  };
  let toRing = () => {};
  const pick = (i: number) => { touched = true; show(i); if (!el.classList.contains("is-open")) toRing(); };
  show(now);
  const stands = await createRing(el, COMPANIES.map(({ id, color }) => ({ id, ...sleeve(id, color) })), { picked: () => now, pick, signal, lost: plain });
  if (!stands || signal.aborted) return false;

  const stops = startPaging(el.closest("main")!, signal), places = () => stageStops(el, "ring", 2.2) ?? [];
  stops.add(places);
  toRing = () => { const last = places().at(-1); if (last) stops.go(last.y, 2.2, true); };
  dots.forEach((dot, i) => dot.addEventListener("click", () => pick(i), { signal }));
  // whoever is reading, or about to click, is not hurried on
  const reading = el.querySelector(".ring-words")!;
  let held = false;
  reading.addEventListener("pointerover", (e) => { held = (e as PointerEvent).pointerType === "mouse"; }, { signal });
  reading.addEventListener("pointerout", () => { held = false; }, { signal });
  reading.addEventListener("focusin", () => { touched = true; }, { signal });
  const next = setInterval(() => {
    if (!touched && !held && !document.hidden && el.classList.contains("is-open") && !el.classList.contains("is-leaving")) show((now + 1) % COMPANIES.length);
  }, STAY);
  signal.addEventListener("abort", () => clearInterval(next));
  return true;
};

/** Subsidiaries: eight arms, one for each company, that take hold of each other and become one ring. First only the marks on the sleeves;
    after one scroll the companies one by one, with their names. The markup is a plain page with the eight logos; lib/subsidiaries draws the arms.
    Without 3D, or with reduced motion, the page is all there is. */
export function SubsidiariesRing({ t }: { t: Copy["subsidiaries"] }) {
  const root = useStage(build);
  return (
    <section className="ring" ref={root}>
      <div className="ring-stage">
        <canvas aria-hidden="true" />
        <i className="ring-stop" /><i className="ring-stop" />
        <h1 className="ring-title">{t.title}</h1>
        <div className="ring-words">
          <p className="ring-label" aria-hidden="true">{t.title}</p>
          <ul className="ring-list">
            {COMPANIES.map(({ id, name, color, url }, i) => {
              const [group, own] = name.split(" ");
              return (
                <li key={id} className={i === OURS ? "ring-company on" : "ring-company"} style={{ "--c": inWords(id, color) } as CSSProperties}>
                  <img src={`/assets/companies/${id}.svg`} alt="" loading="lazy" />
                  <h2 lang="en" dir="ltr">{group} <b>{own}</b></h2>
                  <p>{t.does[id]}</p>
                  {url ? <a href={url} target="_blank" rel="noopener noreferrer" aria-label={`${t.visit}: ${name}`}>{t.visit}</a> : i === OURS && <span className="ring-here">{t.here}</span>}
                </li>
              );
            })}
          </ul>
          <div className="ring-dots">
            {COMPANIES.map(({ id, name, color }, i) => <button key={id} type="button" aria-label={name} aria-pressed={i === OURS} style={{ "--c": color } as CSSProperties} />)}
          </div>
        </div>
      </div>
    </section>
  );
}
