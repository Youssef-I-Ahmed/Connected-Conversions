import { startPaging } from '../hero/paging';
import { journeyStops } from './stops';

/** The Services page: one scroll, one service. */
export function pageJourney(section: HTMLElement, signal: AbortSignal) {
  startPaging(section.closest('main')!, signal).add(() => journeyStops(section) ?? []);
}
