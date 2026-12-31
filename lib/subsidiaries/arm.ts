/* One company's arm: a hand after the one in the logo (a palm and four straight fingers), a white cuff, and a sleeve in the
   company's colour with its mark on it. The arm lies along x and points to +x; the back of the hand is up. */
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clamp, mix } from '../hero/hand';

/** public/assets/company-marks.json: the marks from the company logos, all with the same right ring in the same place.
    x, y: the middle. p: path, where it stands (an SVG matrix), how strong its colour is, and its gradient if the logo has one there.
    ink: the logo's own colour, where the site uses another one for the company.
    A gradient runs from 0 to 1 along run[0] * x + run[1] * y + run[2]; a stop is its place, its colour and how much of it covers the paper. */
type Fade = { run: number[]; stops: [number, string, number][] };
export type Mark = { x: number; y: number; ink?: string; p: [string, number[], number, Fade?][] };

const LENGTH = 520, // of the sleeve
  START = -14, // where it begins, behind the wrist
  WIDTHS: [number, number] = [15, 23], // half of it, at the hand and at the far end
  HEIGHTS: [number, number] = [9.5, 15],
  UP = new T.Vector3(0, 1, 0);

/** The company's colour, or a paler one for the parts of a mark that are paler. */
const tone = (hex: string, strong: number) => new T.Color(hex).convertLinearToSRGB().lerp(new T.Color(1, 1, 1), (1 - strong) * 0.95).convertSRGBToLinear();

const paint = (color: string, strong: number, more: T.MeshPhysicalMaterialParameters = {}) =>
  new T.MeshPhysicalMaterial({ color: tone(color, strong), metalness: 0.12, roughness: 0.32, clearcoat: 0.55, clearcoatRoughness: 0.2, ...more });

const solid = (shape: T.BufferGeometry, material: T.Material) => {
  const m = new T.Mesh(shape, material);
  m.castShadow = m.receiveShadow = true;
  m.frustumCulled = false;
  return m;
};

/** Lays a gradient of the logo on the shape as its vertex colours, as it looks on white paper. x, y: where the path's own 0 is in the shape. */
function lay(body: T.BufferGeometry, { run, stops }: Fade, x: number, y: number) {
  const at = body.attributes.position,
    out = new Float32Array(at.count * 3),
    on = stops.map(([, hex, cover]) => new T.Color(hex).convertLinearToSRGB().lerp(new T.Color(1, 1, 1), 1 - cover)),
    c = new T.Color();
  for (let i = 0; i < at.count; i++) {
    const t = run[0] * (at.getX(i) - x) + run[1] * (y - at.getY(i)) + run[2],
      k = Math.max(1, stops.findIndex(([place], n) => n === stops.length - 1 || t < place)),
      from = stops[k - 1][0];
    c.copy(on[k - 1]).lerp(on[k], clamp((t - from) / (stops[k][0] - from))).convertSRGBToLinear().toArray(out, i * 3);
  }
  body.setAttribute('color', new T.BufferAttribute(out, 3));
}

/** A mark as solids, 150 wide, standing upright around 0. One geometry for each path, with the strength of its colour. */
export function solids({ x, y, p }: Mark): [T.BufferGeometry, number][] {
  return p.map(([d, [a, b, c, e, f, g], strong, fade]) => {
    const path = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`).paths[0],
      place = (line: T.Vector2[]) => {
        const out: T.Vector2[] = [];
        for (const q of line) {
          const v = new T.Vector2(a * q.x + c * q.y + f - x, y - (b * q.x + e * q.y + g));
          if (!out.length || v.distanceTo(out[out.length - 1]) > 0.12) out.push(v); // points that touch break the triangles
        }
        while (out.length > 3 && out[0].distanceTo(out[out.length - 1]) < 0.12) out.pop();
        return out;
      },
      shapes = path.toShapes().map((one) => {
        const { shape, holes } = one.extractPoints(14),
          s = new T.Shape(place(shape));
        s.holes.push(...holes.map((h) => new T.Path(place(h))));
        return s;
      }),
      back = strong < 0.5, // the palest parts run under the others
      // bevelOffset stays 0: the face is then the outline of the logo itself. Drawn in (it was -0.35), the outline crosses itself at sharp ends,
      // and three fills the bend beside them with a straight edge: the broken end of the right ring in Potential, Capital and Flow
      body = new T.ExtrudeGeometry(shapes, { depth: back ? 6.4 : 8, bevelEnabled: true, bevelThickness: 0.3, bevelSize: 0.05, bevelOffset: 0, bevelSegments: 2 });
    body.translate(0, 0, back ? -3.6 : -4);
    const done = toCreasedNormals(body, 0.3);
    if (fade) lay(done, fade, f - x, y - g);
    return [done, strong];
  });
}

/** The mark by itself, in the company's colours. */
export function sign(parts: [T.BufferGeometry, number][], color: string) {
  const g = new T.Group();
  parts.forEach(([shape, strong]) => g.add(solid(shape, paint(color, strong))));
  return g;
}

/** A soft tube along x with round ends, flat enough to print on. at: where the rings are, 0 to 1. */
function tube(from: number, to: number, at: number[], width: (t: number) => number, height: (t: number) => number) {
  const ROUND = 28,
    n = at.length,
    spots: number[] = [],
    faces: number[] = [],
    edge = 0.022,
    end = (t: number) => {
      const d = Math.min(t, 1 - t) / edge;
      return d >= 1 ? 1 : Math.sqrt(Math.max(0, 1 - (1 - d) ** 2)) * 0.35 + 0.65 * Math.min(1, d * 3);
    };
  at.forEach((q, i) => {
    const t = i / (n - 1),
      k = end(t);
    for (let j = 0; j < ROUND; j++) {
      const a = (j / ROUND) * Math.PI * 2,
        c = Math.cos(a),
        s = Math.sin(a);
      spots.push(mix(from, to, q), Math.sign(s) * Math.abs(s) ** 0.75 * height(t) * k, -Math.sign(c) * Math.abs(c) ** 0.75 * width(t) * k);
    }
  });
  for (let i = 0; i < n - 1; i++)
    for (let j = 0; j < ROUND; j++) {
      const a = i * ROUND + j,
        b = i * ROUND + ((j + 1) % ROUND);
      faces.push(a, b, a + ROUND, b, b + ROUND, a + ROUND);
    }
  [0, n - 1].forEach((e) => {
    const o = spots.length / 3;
    spots.push(mix(from, to, at[e]), 0, 0);
    for (let j = 0; j < ROUND; j++) {
      const a = e * ROUND + j,
        b = e * ROUND + ((j + 1) % ROUND);
      faces.push(...(e ? [a, b, o] : [b, a, o]));
    }
  });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(spots, 3));
  g.setIndex(faces);
  g.computeVertexNormals();
  return g;
}
const TIP = [0, 0.004, 0.01, 0.016, 0.022],
  rings = (n: number) => [...TIP, ...Array.from({ length: n - 1 }, (_, i) => mix(0.03, 0.97, (i + 1) / n)), ...TIP.map((x) => 1 - x).reverse()],
  LONG = rings(26);

/** How high the top of the sleeve is at x: what lies on it lies there. */
export function sleeveTop(x: number) {
  const q = clamp((START - x) / LENGTH),
    i = Math.max(0, LONG.findIndex((v) => v > q) - 1);
  return mix(...HEIGHTS, Math.sqrt((i + (q - LONG[i]) / (LONG[i + 1] - LONG[i])) / (LONG.length - 1)));
}

/** The shapes every arm shares. */
export function shapes() {
  const box = (w: number, h: number, d: number, steps: number, r: number) => new RoundedBoxGeometry(w, h, d, steps, r);
  return {
    palm: box(27, 9.4, 28, 6, 4.4),
    wrist: box(20, 9, 17, 5, 4.2),
    near: box(17, 7.2, 6.7, 5, 3.3),
    far: box(16, 6.8, 6.5, 5, 3.2),
    thumb: box(20, 7.6, 7.6, 5, 3.7),
    sleeve: tube(START, START - LENGTH, LONG, (t) => mix(...WIDTHS, Math.sqrt(t)), (t) => mix(...HEIGHTS, Math.sqrt(t))),
    cuff: tube(-7, -19, rings(8), () => 14.6, () => 9.4),
  };
}

export type Arm = ReturnType<typeof arm>;

/** ink: the colour of the mark on the sleeve. */
export function arm(shape: ReturnType<typeof shapes>, parts: [T.BufferGeometry, number][], color: string, ink: string) {
  const group = new T.Group(),
    skin = paint(color, 0.36, { roughness: 0.5, clearcoat: 0.25 }),
    add = (to: T.Object3D, geometry: T.BufferGeometry, x: number) => {
      const m = solid(geometry, skin);
      m.position.x = x;
      to.add(m);
      return m;
    };
  add(group, shape.palm, 13);
  add(group, shape.wrist, -4);
  const fingers = [1, 1.12, 1.06, 0.86].map((long, k) => {
      const a = new T.Group(),
        b = new T.Group();
      a.position.set(24.5, 0, -10.6 + k * 7.05);
      b.position.x = 12.5 * long;
      add(a, shape.near, 6.5).scale.x = long;
      add(b, shape.far, 6).scale.x = long;
      a.add(b);
      group.add(a);
      return [a, b];
    }),
    thumb = new T.Group();
  thumb.position.set(7, -1.5, -12.5);
  add(thumb, shape.thumb, 7);
  group.add(
    thumb,
    solid(shape.sleeve, paint(color, 1, { roughness: 0.62, clearcoat: 0.15, side: T.DoubleSide })),
    solid(shape.cuff, paint(color, 0.06, { roughness: 0.6, clearcoat: 0.1, side: T.DoubleSide })),
  );

  // the mark lies on the sleeve
  const badge = new T.Group(),
    flat = new T.Group();
  parts.forEach(([geometry, strong]) => {
    const pale = strong < 0.75,
      m = solid(geometry, new T.MeshStandardMaterial({ color: ink, roughness: 0.6, envMapIntensity: 0.6, transparent: pale, opacity: pale ? 0.72 : 1 }));
    m.castShadow = false;
    flat.add(m);
  });
  flat.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
  badge.add(flat);
  group.add(badge);

  return {
    group,
    /** where the mark is on the sleeve, how large, and how far it is turned */
    print(x: number, size: number, turn: number) {
      badge.position.set(x, sleeveTop(x) + 1.2, 0);
      badge.rotation.y = turn;
      flat.scale.set(size, size, size * 0.4);
    },
    /** how closed each finger is: 0 straight, 1 round an arm */
    grip(closed: number[]) {
      fingers.forEach(([a, b], k) => {
        a.rotation.set(0, -(k - 1.5) * 0.08 * (1 - closed[k]), -closed[k] * 0.95);
        b.rotation.z = -closed[k] * 1.25;
      });
      thumb.rotation.set(0, mix(0.75, 0.25, closed[0]), -closed[0] * 1.15);
    },
  };
}
