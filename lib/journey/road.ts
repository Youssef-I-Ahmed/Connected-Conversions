import { clamp, mix } from '../hero/hand';
import { LOOP } from '../hero/hand-data';
import { LINE } from '../why/line';

/** The solids are centred on the emblem: this is its middle. */
export const CX = 73.75,
  CY = 35.8;

/** The value of a list between two of its entries. */
export const between = (list: number[], at: number) => {
  const i = Math.min(list.length - 2, Math.floor(at));
  return mix(list[i], list[i + 1], at - i);
};

/** LINE, which is drawn smaller, in the emblem's place and size */
const MIDDLE = Array.from({ length: LINE.length / 2 }, (_, i) => [LINE[i * 2] * 1.6575 + 0.1 - CX, CY + 0.7 - LINE[i * 2 + 1] * 1.6575]);

/** The place on the middle of the band that is nearest to this one. */
function onLine(x: number, y: number) {
  let near = 1e9,
    at = [x, y];
  for (let i = 1; i < MIDDLE.length; i++) {
    const [ax, ay] = MIDDLE[i - 1],
      bx = MIDDLE[i][0] - ax,
      by = MIDDLE[i][1] - ay,
      t = clamp(((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by)),
      d = Math.hypot(ax + bx * t - x, ay + by * t - y);
    if (d < near) {
      near = d;
      at = [ax + bx * t, ay + by * t];
    }
  }
  return at;
}

/** The middle of the loop's band, from the hand all the way round. */
export function road() {
  const edge: number[][] = [];
  for (let i = 0; i < LOOP.length; i += 5) edge.push([LOOP[i + 4], LOOP[i] - CX, CY - LOOP[i + 1]]);
  const xs: number[] = [],
    ys: number[] = [];
  for (let k = 0; k <= 40; k++) {
    const near = edge.filter((q) => q[0] >= 0 && Math.abs(q[0] - k / 40) < 0.03);
    // the outline has more points on one edge than on the other: their average alone is not the middle
    const [x, y] = onLine(near.reduce((s, q) => s + q[1], 0) / near.length, near.reduce((s, q) => s + q[2], 0) / near.length);
    xs.push(x);
    ys.push(y);
  }
  return (u: number) => [between(xs, clamp(u) * 40), between(ys, clamp(u) * 40)];
}
