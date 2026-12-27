"use client";
import type { Copy } from "@/i18n/en";
import { useStage } from "./useStage";

const build = async (el: HTMLElement, signal: AbortSignal, plain: () => void) => {
  const [{ createCity }, { pageStops }] = await Promise.all([import("@/lib/about/city"), import("@/lib/journey/page")]);
  if (signal.aborted || !createCity(el, signal, plain)) return false;
  pageStops(el, signal, "city", 1.6);
  return true;
};

/** About, vision and mission: from a street at night up to the morning, where the streets are the logo. One scroll for each text.
    The markup is a plain page; lib/about draws the city behind it. Without 3D, or with reduced motion, the page is all there is. */
export function AboutCity({ t }: { t: Copy["about"] }) {
  const root = useStage(build);
  const [who, belief, how, path, result] = t.text;
  return (
    <section className="city" ref={root} data-dark>
      <div className="city-stage">
        <canvas aria-hidden="true" />
        <div className="city-stops">
          <article className="city-stop on"><h1 className="city-name">{t.title}</h1><p>{who}</p></article>
          <article className="city-stop"><p className="city-say">{belief}</p><p>{how}</p></article>
          <article className="city-stop"><p>{path}</p><p>{result}</p></article>
          <article className="city-stop"><h2 className="city-name">{t.vision}</h2><p>{t.visionText}</p></article>
          <article className="city-stop"><h2 className="city-name">{t.mission}</h2><p>{t.missionText}</p></article>
        </div>
      </div>
    </section>
  );
}
