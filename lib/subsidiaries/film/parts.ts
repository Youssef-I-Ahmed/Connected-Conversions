/* What the things in the film are made of: materials, simple shapes, drawn textures, and a company's mark. Metres. */
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export type Parts = [T.BufferGeometry, number][];
/** what a thing carries: the company's colour and its mark. ink: the colour of the mark itself */
export type Brand = { color: string; ink: string; parts: Parts };

type Opt = { map?: T.Texture; rough?: number; metal?: number; side?: T.Side; bump?: T.Texture; clear?: number };
export const mat = (color: string, { map, rough = 0.7, metal = 0, side = T.FrontSide, bump, clear = 0 }: Opt = {}) =>
  new T.MeshPhysicalMaterial({ color, map: map ?? null, bumpMap: bump ?? null, bumpScale: 0.6, roughness: rough, metalness: metal, side, clearcoat: clear, clearcoatRoughness: 0.25, specularIntensity: metal ? 1 : 0.35 });
export function mesh(g: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(g, m);
  o.position.set(x, y, z); o.castShadow = o.receiveShadow = true;
  return o;
}
export const box = (w: number, h: number, d: number, m: T.Material, x = 0, y = 0, z = 0, r = 0.006) => mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), m, x, y, z);
export const rod = (a: number, b: number, h: number, m: T.Material, x = 0, y = 0, z = 0, n = 40) => mesh(new T.CylinderGeometry(a, b, h, n), m, x, y, z);
export const spin = (p: [number, number][], m: T.Material, x = 0, y = 0, z = 0) => mesh(new T.LatheGeometry(p.map(([r, h]) => new T.Vector2(r, h)), 56), m, x, y, z);

export function canvas(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, repeat?: [number, number]) {
  const e = document.createElement('canvas');
  e.width = w; e.height = h;
  draw(e.getContext('2d')!);
  const t = new T.CanvasTexture(e);
  t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
export const seeded = (q: number) => () => (q = (q * 16807) % 2147483647) / 2147483647;
export function grain(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, base: string, dark: string, rnd: () => number, lines = 46) {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  c.fillStyle = base; c.fillRect(x, y, w, h);
  c.strokeStyle = dark;
  for (let i = 0; i < lines; i++) {
    const at = y + rnd() * h, bend = (rnd() - 0.5) * h * 0.18, wave = rnd() * 6;
    c.globalAlpha = 0.05 + rnd() * 0.16; c.lineWidth = 0.6 + rnd() * 2.6;
    c.beginPath(); c.moveTo(x, at);
    for (let k = 1; k <= 8; k++) c.lineTo(x + (w * k) / 8, at + Math.sin(k * 0.8 + wave) * bend);
    c.stroke();
  }
  c.restore();
}
const wood = (base: string, dark: string, seed = 7) => canvas(1024, 512, (c) => grain(c, 0, 0, 1024, 512, base, dark, seeded(seed), 110));
export const leather = () => canvas(256, 256, (c) => {
  const r = seeded(11); c.fillStyle = '#888'; c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) { c.fillStyle = r() > 0.5 ? 'rgb(255 255 255 / .16)' : 'rgb(0 0 0 / .18)'; c.beginPath(); c.arc(r() * 256, r() * 256, 1 + r() * 3.2, 0, 7); c.fill(); }
}, [3, 3]);
export const BRASS = () => mat('#d2a55a', { metal: 0.9, rough: 0.28 });
export const STEEL = () => mat('#d5d3d2', { metal: 0.92, rough: 0.2 });
export const WALNUT = () => mat('#ffffff', { map: wood('#8a5a3b', '#3d2013'), rough: 0.5, clear: 0.2 });
export const DARK = () => mat('#2a1a1a', { rough: 0.45 });
export const PAPER = () => mat('#fffdf9', { rough: 0.9 });
export const WHITE = () => mat('#fbf6f1', { rough: 0.6 });

/** The gradient of a logo for its white version: white where the logo has its own colour, the ground showing through where it is paler. */
function turned(shape: T.BufferGeometry, ink: string) {
  const from = shape.attributes.color, out = shape.clone(), to = new Float32Array(from.count * 3), c = new T.Color(), own = new T.Color(ink), light = (x: T.Color) => x.r * 0.3 + x.g * 0.59 + x.b * 0.11, base = light(own);
  let most = 0.01;
  for (let i = 0; i < from.count; i++) most = Math.max(most, light(c.fromBufferAttribute(from, i)) - base);
  for (let i = 0; i < from.count; i++) { const k = Math.max(0, (light(c.fromBufferAttribute(from, i)) - base) / most); c.set('#ffffff').lerp(own, k).toArray(to, i * 3); }
  out.setAttribute('color', new T.BufferAttribute(to, 3));
  return out;
}
/** white or in its colour; flat like print, or solid. size: metres wide. */
export function mark({ ink, parts }: Brand, size: number, { white = false, deep = 0.12, solid = false } = {}) {
  const g = new T.Group(), k = size / 150;
  parts.forEach(([shape, strong], i) => {
    const own = !!shape.attributes.color; // a gradient of the logo
    const c = new T.Color(white || own ? '#ffffff' : ink).convertLinearToSRGB();
    if (!white && !own && strong < 1) c.lerp(new T.Color(1, 1, 1), 1 - strong);
    c.convertSRGBToLinear();
    const m = solid
      ? new T.MeshPhysicalMaterial({ color: c, roughness: 0.45, specularIntensity: 0.15, vertexColors: own })
      : new T.MeshBasicMaterial({ color: c, vertexColors: own, transparent: white && !own && strong < 1, opacity: white && !own && strong < 1 ? 0.45 + strong * 0.4 : 1 });
    const o = new T.Mesh(white && own ? turned(shape, ink) : shape, m);
    o.position.z = i * 0.25; o.castShadow = solid; g.add(o);
  });
  g.scale.set(k, k, k * deep);
  const out = new T.Group();
  out.add(g);
  return out;
}
export function chair(color: string) {
  const g = new T.Group(), m = mat(color, { rough: 0.55, bump: leather() }), l = DARK();
  g.add(box(0.52, 0.1, 0.5, m, 0, 0.47, 0, 0.045));
  const back = box(0.52, 0.62, 0.09, m, 0, 0.84, -0.25, 0.045);
  back.rotation.x = -0.14; g.add(back);
  [-1, 1].forEach((s) => { g.add(box(0.06, 0.05, 0.4, l, s * 0.29, 0.68, -0.02, 0.02), rod(0.012, 0.012, 0.22, l, s * 0.29, 0.56, 0.12)); });
  g.add(rod(0.03, 0.03, 0.34, l, 0, 0.26, 0));
  for (let i = 0; i < 5; i++) { const f = box(0.3, 0.03, 0.045, l, 0.15, 0.06, 0, 0.012), a = new T.Group(); a.add(f); a.rotation.y = (i / 5) * Math.PI * 2 + 0.3; g.add(a); }
  return g;
}
export function plant(size = 1, seed = 3) {
  const g = new T.Group(), r = seeded(seed), green = [mat('#3f6b4f', { side: T.DoubleSide, rough: 0.6 }), mat('#2f5741', { side: T.DoubleSide, rough: 0.6 })];
  g.add(spin([[0, 0], [0.1, 0], [0.135, 0.2], [0.125, 0.2], [0.115, 0.17], [0, 0.17]], WHITE()));
  for (let i = 0; i < 17; i++) {
    const l = 0.32 + r() * 0.3, s = new T.PlaneGeometry(0.085, l, 4, 8).translate(0, l / 2, 0), p = s.attributes.position, lean = 0.35 + r() * 0.75;
    for (let v = 0; v < p.count; v++) {
      const q = p.getY(v) / l, w = Math.sin(Math.min(1, q * 1.05 + 0.04) * Math.PI) ** 0.75, x = p.getX(v) * w, a = q * lean;
      p.setXYZ(v, x, Math.sin(Math.PI / 2 - a) * q * l, Math.sin(a) * q * l + Math.abs(x) * 0.45);
    }
    s.computeVertexNormals();
    const o = mesh(s, green[i % 2], 0, 0.17, 0); o.rotation.y = i * 2.4 + r(); g.add(o);
  }
  g.scale.setScalar(size);
  return g;
}
