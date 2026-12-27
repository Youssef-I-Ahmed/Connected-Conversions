import Lenis from 'lenis';
import { createHero } from './hero';
import { journeyStops } from '../journey/stops';
import { createStops, paginate } from './stops';

/** Starts the scroll story on Home: the hero's two scenes, then one stop for every block under it. */
export function startHome(track: HTMLElement, stage: HTMLElement, signal: AbortSignal) {
  const at = createHero(track, stage, signal);
  if (!at) return; // no WebGL: the page as designed
  const sheet = track.closest('main')!;

  const lenis = new Lenis({ lerp: 0.1, virtualScroll: () => false });
  let raf = requestAnimationFrame(function glide(t) {
    lenis.raf(t);
    raf = requestAnimationFrame(glide);
  });
  const restoration = history.scrollRestoration;
  history.scrollRestoration = 'manual';
  signal.addEventListener('abort', () => {
    cancelAnimationFrame(raf);
    lenis.destroy();
    history.scrollRestoration = restoration;
  });

  const stops = createStops(lenis, sheet, signal);
  const scene = (y: number, t: number) => ({ y, t, slow: true });
  const blocks = [...sheet.querySelectorAll<HTMLElement>('.home-services .title, .home-services .hand-card, .journey .title, .journey-stop')];
  stops.add(() => [
    scene(at.shut, 3),
    scene(at.stop, 2.1),
    ...(journeyStops(sheet.querySelector<HTMLElement>('.journey')) ??
      paginate(blocks, sheet).filter((y) => y > at.stop + innerHeight * 0.2)),
  ]);

  // already on Home, the logo and the Home link go back to the first scene
  document.addEventListener('click', (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || !(e.target as Element).closest('.home-link, .header nav a[aria-current]')) return;
    e.preventDefault();
    stops.go(0);
  }, { capture: true, signal });
}
