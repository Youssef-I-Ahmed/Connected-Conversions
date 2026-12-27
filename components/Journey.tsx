"use client";
import type { Copy } from "@/i18n/en";
import { useStage } from "./useStage";

const shared = async (el: HTMLElement, signal: AbortSignal, plain: () => void) => {
  const { createJourney } = await import("@/lib/journey/journey");
  return !signal.aborted && createJourney(el, signal, plain);
};
const own = async (el: HTMLElement, signal: AbortSignal, plain: () => void) => {
  const [stands, { pageStops }] = await Promise.all([shared(el, signal, plain), import("@/lib/journey/page")]);
  if (stands && !signal.aborted) pageStops(el, signal, "journey");
  return stands;
};

/** Services, on Home and on their own page: the six services as stops on the logo's own road. The markup is a plain list; lib/journey draws the road
    beside it and shows one service at a time. Without 3D, or with reduced motion, the list is all there is.
    page: the section is the whole page, so it also takes care of the one-scroll-one-service itself (on Home the hero does). */
export function Journey({ t, page: whole = false }: { t: Copy["services"]; page?: boolean }) {
  const [Title, Name, Areas] = whole ? (["h1", "h2", "h3"] as const) : (["h2", "h3", "h4"] as const);
  const root = useStage(whole ? own : shared);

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
