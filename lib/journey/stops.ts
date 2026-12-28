import { pageTop } from '../hero/stops';

/** Where the page rests in a section whose .name-stage sticks: one place for each .name-stop. Null while they are a plain list.
    t: seconds from one to the next. end: seconds to the last one */
export function stageStops(section: HTMLElement | null, name: string, t = 1.25, end = t) {
  const stage = section?.querySelector<HTMLElement>(`.${name}-stage`);
  if (!section || !stage || getComputedStyle(stage).position !== 'sticky') return null;
  const legs = section.querySelectorAll(`.${name}-stop`).length - 1,
    from = pageTop(section),
    leg = (section.offsetHeight - stage.offsetHeight) / legs;
  return Array.from({ length: legs + 1 }, (_, i) => (i ? { y: from + i * leg, t: i === legs ? end : t, slow: true } : { y: from }));
}
