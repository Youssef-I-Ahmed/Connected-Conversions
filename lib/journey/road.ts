import { clamp, mix } from '../hero/hand';
import { LOOP } from '../hero/hand-data';

/** The solids are centred on the emblem: this is its middle. */
export const CX = 73.75,
  CY = 35.8;

/** The value of a list between two of its entries. */
export const between = (list: number[], at: number) => {
  const i = Math.min(list.length - 2, Math.floor(at));
  return mix(list[i], list[i + 1], at - i);
};

/** The middle of the loop's band, from the hand all the way round. */
export function road() {
  const edge: number[][] = [];
  for (let i = 0; i < LOOP.length; i += 5) edge.push([LOOP[i + 4], LOOP[i] - CX, CY - LOOP[i + 1]]);
  const xs: number[] = [],
    ys: number[] = [];
  for (let k = 0; k <= 40; k++) {
    const near = edge.filter((q) => q[0] >= 0 && Math.abs(q[0] - k / 40) < 0.03);
    xs.push(near.reduce((s, q) => s + q[1], 0) / near.length);
    ys.push(near.reduce((s, q) => s + q[2], 0) / near.length);
  }
  return (u: number) => [between(xs, clamp(u) * 40), between(ys, clamp(u) * 40)];
}
