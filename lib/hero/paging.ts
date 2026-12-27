import Lenis from 'lenis';
import { createStops } from './stops';

/** One scroll, one move, for the page inside sheet. Add the places it rests at to what this returns. */
export function startPaging(sheet: HTMLElement, signal: AbortSignal) {
  const lenis = new Lenis({ lerp: 0.1, virtualScroll: () => false });
  let raf = requestAnimationFrame(function glide(t) {
    lenis.raf(t);
    raf = requestAnimationFrame(glide);
  });
  signal.addEventListener('abort', () => {
    cancelAnimationFrame(raf);
    lenis.destroy();
  });
  return createStops(lenis, sheet, signal);
}
