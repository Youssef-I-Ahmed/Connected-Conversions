import { pageTop } from '../hero/stops';

/** Where the page rests on Home's services: one place for each. Null while they are a plain list. */
export function journeyStops(section: HTMLElement | null) {
  const stage = section?.querySelector<HTMLElement>('.journey-stage');
  if (!section || !stage || getComputedStyle(stage).position !== 'sticky') return null;
  const legs = section.querySelectorAll('.journey-stop').length - 1,
    from = pageTop(section),
    leg = (section.offsetHeight - stage.offsetHeight) / legs;
  return Array.from({ length: legs + 1 }, (_, i) => (i ? { y: from + i * leg, t: 1.25, slow: true } : { y: from }));
}
