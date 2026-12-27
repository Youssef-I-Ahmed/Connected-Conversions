"use client";
import type { Copy } from "@/i18n/en";
import type { Road } from "@/lib/why/ride";
import { useStage } from "./useStage";

const build = async (el: HTMLElement, signal: AbortSignal, plain: () => void) => {
  const [{ createRide }, { pageStops }, road] = await Promise.all([
    import("@/lib/why/ride"),
    import("@/lib/journey/page"),
    fetch("/assets/why-road.json", { signal }).then((r) => r.json() as Promise<Road>),
  ]);
  if (signal.aborted || !createRide(el, road, signal, plain)) return false;
  pageStops(el, signal, "why", 1.4);
  return true;
};

/** Why us: a ride along the logo, one reason at each arch, one scroll for each. The markup is a plain list; lib/why draws the road behind it.
    Without 3D, or with reduced motion, the list is all there is. */
export function WhyRide({ t }: { t: Copy["why"] }) {
  const root = useStage(build);
  return (
    <section className="why-ride" ref={root}>
      <div className="why-stage">
        <canvas aria-hidden="true" />
        <h1 className="title" data-type><span className="line">{t.title}</span></h1>
        <div className="why-stops">
          {t.items.map((w, i) => (
            <article className={i ? "why-stop" : "why-stop on"} key={w.title}><h2 className="why-name">{w.title}</h2><p>{w.text}</p></article>
          ))}
          <article className="why-stop"><h2 className="why-name">{t.line.split(/(?<=\.) /).map((s) => <span key={s}>{s} </span>)}</h2></article>
        </div>
      </div>
    </section>
  );
}
