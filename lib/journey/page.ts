import { startPaging } from '../hero/paging';
import { stageStops } from './stops';

/** A section that is a page of its own: one scroll, one of its stops. name, t, end: see stageStops */
export function pageStops(section: HTMLElement, signal: AbortSignal, name: string, t?: number, end?: number) {
  startPaging(section.closest('main')!, signal).add(() => stageStops(section, name, t, end) ?? []);
}
