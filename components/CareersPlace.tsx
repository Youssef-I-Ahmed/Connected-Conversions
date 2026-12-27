"use client";
import type { Copy } from "@/i18n/en";
import { useStage } from "./useStage";

const build = async (el: HTMLElement, signal: AbortSignal, plain: () => void) => {
  const [{ createPlace }, { pageStops }] = await Promise.all([import("@/lib/careers/place"), import("@/lib/journey/page")]);
  if (signal.aborted || !createPlace(el, signal, plain)) return false;
  pageStops(el, signal, "place", 1.7);
  return true;
};

/** Careers: a crowd comes together as the logo, and one place in it is still empty: yours. One scroll for each text.
    The markup is a plain page; lib/careers draws the people behind it. Without 3D, or with reduced motion, the page is all there is. */
export function CareersPlace({ t }: { t: Copy["careers"] }) {
  const root = useStage(build);
  const [who, how, you] = t.text;
  return (
    <section className="place" ref={root}>
      <div className="place-stage">
        <canvas aria-hidden="true" />
        <div className="place-stops">
          <article className="place-stop on"><h1 className="place-name">{t.title}</h1><p className="place-lead">{t.lead}</p></article>
          <article className="place-stop"><p>{who}</p></article>
          <article className="place-stop"><p>{how}</p><p>{you}</p></article>
          <article className="place-stop"><h2 className="place-close">{t.close.split(/(?<=\.) /).map((s) => <span key={s}>{s} </span>)}</h2></article>
        </div>
      </div>
    </section>
  );
}
