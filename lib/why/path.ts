/* Where the eye is on the ride: along the road, through the middle of every arch, and at the end up over the logo.
   It is worked out once for a size of the picture, and then only read. */
import { Matrix4, Quaternion, Vector3 } from 'three';
import { clamp, mix } from '../hero/hand';
import { LINE } from './line';

export const POINTS = 512,
  GATES = [0.11, 0.25, 0.4, 0.55, 0.7, 0.84], // where on the road each arch stands, 0 to 1
  LAST = GATES.length, // the stop after the last arch: the whole logo from above
  RISE = 1.4, // how high over the road the middle of an arch is
  UP = new Vector3(0, 0, 1);

const BACK = 0.1, // how far before its arch the visitor stops
  EACH = 100, // places worked out from one stop to the next
  FREE = 3; // how far from the middle of an arch the eye may pass: its inside is 4.6. Through the last one it goes fast, so it aims closer

/** 0 at a, 1 at b, and soft at both ends */
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const bell = (x: number) => Math.exp(-x * x);

/** Every place becomes the average of its neighbours; the ends stay. wide: how many of them count */
function soften(list: Vector3[], wide: number) {
  const n = list.length;
  return list.map((_, i) => {
    const sum = new Vector3(),
      reach = Math.min(wide * 3, i, n - 1 - i);
    let all = 0;
    for (let k = -reach; k <= reach; k++) {
      const w = bell(k / wide);
      sum.addScaledVector(list[i + k], w);
      all += w;
    }
    return sum.divideScalar(all);
  });
}

/** The top of the road, from its far end to the hand. It climbs in the middle, to pass over itself. */
export const TOP = soften(
  Array.from({ length: POINTS }, (_, i) => {
    const t = 1 - i / (POINTS - 1),
      f = t * (LINE.length / 2 - 1),
      a = Math.min(LINE.length / 2 - 2, Math.floor(f)) * 2,
      q = f - a / 2;
    return new Vector3(
      mix(LINE[a], LINE[a + 2], q) - 44.44,
      21.9 - mix(LINE[a + 1], LINE[a + 3], q),
      3.4 * bell((t - 0.47) / 0.15) - 2.4 * smooth(0.8, 1, t) - 1.1 * bell(t / 0.16) + 1.85,
    );
  }),
  5,
);
const read = (list: Vector3[], at: number, out: Vector3) => {
  const f = clamp(at) * (list.length - 1),
    a = Math.min(list.length - 2, Math.floor(f));
  return out.copy(list[a]).lerp(list[a + 1], f - a);
};
export const along = (s: number, out = new Vector3()) => read(TOP, s, out);
export const heading = (s: number) => {
  const from = Math.min(s, 0.996);
  return along(from + 0.004).sub(along(from)).setZ(0).normalize();
};

/** How far the eye has gone up from the road to its place over the logo, 0 to 1. at: 0 the first stop, LAST the end */
export const risen = (at: number) => {
  return smooth(LAST - 0.68, LAST, at);
};

/** How far along the road the ride has come, 0 to 1: at a stop, its arch */
export const reached = (at: number) => {
  const i = Math.min(LAST - 2, Math.floor(at));
  return at < LAST - 1 ? mix(GATES[i], GATES[i + 1], at - i) : GATES[LAST - 1] + 0.2 * smooth(LAST - 1, LAST - 0.4, at);
};

/** tall: an upright screen. over: the last place, straight above the logo. Returns a function that puts the eye at a stop, or between two. */
export function createPath(tall: boolean, over: Vector3) {
  const eyes: Vector3[] = [],
    aims: Vector3[] = [],
    tops: Vector3[] = [],
    middle = new Vector3(0, over.y, 0);
  for (let n = 0; n <= LAST * EACH; n++) {
    const at = n / EACH,
      s = reached(at) - BACK,
      here = along(s),
      gate = along(s + BACK);
    // a little behind and above the people, looking through the next arch
    const eye = here.clone().addScaledVector(gate.clone().sub(here).setZ(0).normalize(), tall ? -6.4 : -5.5),
      aim = along(s + BACK * 0.62).lerp(gate, 0.5);
    eye.z = Math.max(here.z, gate.z - 1) + (tall ? 6.4 : 4.9);
    aim.z = gate.z + (tall ? 7.2 : 6.5);
    // through an arch, not through its stone: near one the eye comes to the middle of the way
    for (const g of GATES) {
      const post = along(g),
        ahead = heading(g),
        side = new Vector3().crossVectors(ahead, UP),
        off = eye.clone().sub(post),
        far = off.dot(ahead);
      if (Math.abs(g - s) > 0.15) continue; // another part of the road, that only comes by here
      const x = off.dot(side),
        z = off.z - RISE,
        near = (Math.min(1, (g === GATES[LAST - 1] ? FREE / 3 : FREE) / Math.max(0.01, Math.hypot(x, z))) - 1) * bell(far / 6);
      eye.addScaledVector(side, x * near).addScaledVector(UP, z * near);
      aim.z += z * near * 0.2;
    }
    // at the end it circles up round the logo, and turns to it on the way
    const w = risen(at),
      out = eye.clone().sub(middle),
      flat = Math.hypot(out.x, out.y),
      round = mix((Math.atan2(out.y, out.x) + 2 * Math.PI) % (2 * Math.PI), 1.5 * Math.PI, w),
      high = mix(Math.atan2(out.z, flat), Math.PI / 2, w),
      far = Math.exp(mix(Math.log(out.length()), Math.log(over.z), w));
    const look = aim.sub(eye).normalize();
    if (w > 0) eye.set(Math.cos(round) * Math.cos(high), Math.sin(round) * Math.cos(high), Math.sin(high)).multiplyScalar(far).add(middle);
    eyes.push(eye);
    const to = middle.clone().sub(eye).normalize(),
      k = smooth(LAST - 0.8, LAST - 0.34, at),
      wide = Math.max(0.001, look.angleTo(to));
    aims.push(look.multiplyScalar(Math.sin((1 - k) * wide)).addScaledVector(to, Math.sin(k * wide)).normalize());
    tops.push(UP.clone().lerp(new Vector3(-Math.cos(round) * Math.sin(high), -Math.sin(round) * Math.sin(high), Math.cos(high)), w).normalize());
  }
  const lists = [eyes, aims, tops].map((l) => soften(l, 7)),
    aim = new Vector3(),
    top = new Vector3(),
    m = new Matrix4();
  return (at: number, place: Vector3, turn: Quaternion) => {
    read(lists[0], at / LAST, place);
    turn.setFromRotationMatrix(m.lookAt(place, read(lists[1], at / LAST, aim).add(place), read(lists[2], at / LAST, top)));
  };
}
