/* The eight things on the way to the deal, one for each company. Metres; each stands with its foot at 0 and faces +z, where the visitor is.
   story.ts says which company has which. Every one can carry any company: b is its colour and its mark. */
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { clamp, mix, smooth } from '../../hero/hand';
import { BRASS, DARK, PAPER, STEEL, WALNUT, WHITE, box, canvas, leather, mark, mat, mesh, plant, rod, seeded, spin, type Brand } from './parts';
import type { Kind } from './story';

type V = [number, number, number];
export type Thing = {
  group: T.Group;
  /** on: 0 to 1 as the visitor arrives. t: seconds */
  move: (on: number, t: number) => void;
  /** the small things say themselves how they are seen: what the camera looks at, from where, and how many metres high the picture is there */
  view?: { look: V; from: V; high: number };
  /** the pen, for the hand to hold, and which way it leans */
  pen?: T.Group;
};
type Make = (b: Brand) => Thing;

const hide = (b: Brand) => mat(b.color, { rough: 0.55, bump: leather() });
const tube = (p: V[], r: number, m: T.Material, n = 60) => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p.map((q) => new T.Vector3(...q)), false, 'catmullrom', 0.5), n, r, 14), m);
const books = (g: T.Group, x0: number, x1: number, y: number, z: number, r: () => number, tall = 0.3, colors = ['#491017', '#f2e6da', '#7b4b3a', '#d8b98c', '#2c3f3a', '#e9d3c4', '#6c2a30', '#c9a06b', '#3b2a28']) => {
  const list: { x: number; w: number; h: number; d: number; c: string; lean: number }[] = [];
  for (let x = x0; x < x1 - 0.02;) { const w = 0.018 + r() * 0.034; if (x + w > x1) break; if (r() > 0.93) { x += 0.05; continue; } list.push({ x: x + w / 2, w: w - 0.0015, h: tall * (0.68 + r() * 0.3), d: 0.17 + r() * 0.06, c: colors[Math.floor(r() * colors.length)], lean: 0 }); x += w; }
  const by = new Map<string, typeof list>();
  list.forEach((b) => by.set(b.c, [...(by.get(b.c) ?? []), b]));
  by.forEach((l, c) => {
    const o = new T.InstancedMesh(new RoundedBoxGeometry(1, 1, 1, 2, 0.06), mat(c, { rough: 0.62 }), l.length), m = new T.Matrix4();
    l.forEach((b, i) => o.setMatrixAt(i, m.makeScale(b.w, b.h, b.d).setPosition(b.x, y + b.h / 2, z)));
    o.castShadow = o.receiveShadow = true; o.computeBoundingSphere(); g.add(o);
  });
};


/** visiting cards */
const cards: Make = (b) => {
  const g = new T.Group(), W = 0.135, H = 0.085, w = WALNUT(), own = mat(b.color, { rough: 0.6 }), white = PAPER();
  g.add(box(0.17, 0.034, 0.07, w, 0, 0.017, -0.02, 0.005)); for (let i = 0; i < 7; i++) { const c = box(W, H, 0.0011, i ? (i % 2 ? own : white) : white, (i % 3 - 1) * 0.0006, 0.06, 0.004 - i * 0.0042, 0.0004); c.rotation.x = -0.2; g.add(c); if (!i) { const m = mark(b, 0.093, { deep: 0.05 }), t = new T.Group(); m.position.z = 0.0008; t.add(m); t.position.copy(c.position); t.rotation.x = -0.2; t.translateY(0.004); g.add(t); } }
  const fan = new T.Group(); fan.position.set(0.125, 0, 0.075); g.add(fan); for (let i = 0; i < 4; i++) { const c = new T.Group(), top = i === 3; c.add(box(W * 0.86, 0.0011, H * 0.86, i % 2 ? own : white, 0, 0, 0, 0.0004)); if (top) { const m = mark(b, 0.074, { white: true, deep: 0.05 }); m.rotation.x = -Math.PI / 2; m.position.y = 0.0008; c.add(m); } c.position.y = 0.0008 + i * 0.0012; c.rotation.y = 0.62 - i * 0.17; fan.add(c); }
  return { group: g, view: { look: [0.035, 0.045, 0.02], from: [-0.1, 0.26, 0.54], high: 0.19 }, move: () => {} };
};

/** a bookcase; one book comes off the shelf */
const book: Make = (b) => {
  const g = new T.Group(), w = WALNUT(), r = seeded(41), W = 2.1, D = 0.32;
  g.add(box(W, 2.5, 0.03, w, 0, 1.25, -D / 2), box(0.05, 2.5, D, w, -W / 2, 1.25, 0), box(0.05, 2.5, D, w, W / 2, 1.25, 0), box(W + 0.12, 0.07, D + 0.08, w, 0, 2.52, 0.01), box(W + 0.04, 0.09, D + 0.03, w, 0, 0.045, 0));
  [0.09, 0.52, 0.93, 1.38, 1.79, 2.14].forEach((y, i) => {
    g.add(box(W, 0.03, D, w, 0, y, 0));
    if (i === 5) { books(g, -0.95, -0.2, y + 0.015, 0, r, 0.27); books(g, 0.35, 1, y + 0.015, 0, r, 0.27); return; }
    if (i === 2) { books(g, -1, -0.3, y + 0.015, 0, r, 0.36); books(g, 0.34, 1, y + 0.015, 0, r, 0.36); return; }
    if (i === 3) { books(g, -1, -0.1, y + 0.015, 0, r); g.add(plant(0.42, 9).translateX(0.12).translateY(y + 0.015)); books(g, 0.32, 1, y + 0.015, 0, r); return; }
    books(g, -1, 1, y + 0.015, 0, r, 0.33);
  });
  const vol = new T.Group(), cover = mat(b.color, { rough: 0.55, bump: leather() });
  vol.add(box(0.29, 0.38, 0.006, cover, 0, 0, 0.026, 0.003), box(0.29, 0.38, 0.006, cover, 0, 0, -0.026, 0.003), box(0.012, 0.38, 0.058, cover, -0.143, 0, 0, 0.005), box(0.272, 0.362, 0.045, mat('#f6ecdc', { rough: 0.95 }), 0.002, 0, 0, 0.002));
  const m = mark(b, 0.205, { white: true }); m.position.z = 0.0297; vol.add(m);
  vol.add(box(0.2, 0.0022, 0.001, BRASS(), 0, -0.125, 0.0296, 0.0004), box(0.2, 0.0022, 0.001, BRASS(), 0, 0.125, 0.0296, 0.0004));
  vol.position.set(0.02, 1.145, 0); g.add(vol);
  return { group: g, move: (o, t) => { vol.position.z = 0.02 + o * 0.3; vol.position.y = 1.145 + o * 0.035 + Math.sin(t * 1.1) * 0.006 * o; vol.rotation.set(-0.05 * o, -0.32 * o + Math.sin(t * 0.8) * 0.05 * o, 0); } };
};

/** an award of crystal */
const trophy: Make = (b) => {
  const g = new T.Group(), s = new T.Shape(), W = 0.17, H = 0.21; s.moveTo(-W / 2, 0); s.lineTo(W / 2, 0); s.lineTo(W / 2, H * 0.78); s.quadraticCurveTo(0, H * 1.2, -W / 2, H * 0.78); s.closePath();
  g.add(box(0.21, 0.044, 0.1, WALNUT(), 0, 0.022, 0, 0.005), box(0.19, 0.012, 0.085, mat(b.color, { rough: 0.35, clear: 0.6 }), 0, 0.05, 0, 0.003), box(0.09, 0.022, 0.002, BRASS(), 0, 0.022, 0.051, 0.0008));
  const c = mesh(new T.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 3, curveSegments: 40 }), new T.MeshPhysicalMaterial({ color: '#dcebee', roughness: 0.04, transparent: true, opacity: 0.24, specularIntensity: 1, clearcoat: 1, side: T.DoubleSide, depthWrite: false })); c.castShadow = false; c.userData.clear = true; c.position.set(0, 0.058, -0.015); g.add(c); const e = new T.LineSegments(new T.EdgesGeometry(new T.ExtrudeGeometry(s, { depth: 0.036, bevelEnabled: false, curveSegments: 24 }), 30), new T.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55 })); e.position.set(0, 0.058, -0.018); g.add(e);
  const m = mark(b, 0.12, { solid: true, deep: 0.6 }); m.position.set(0, 0.058 + H * 0.5, 0.0215); /* it lies on the face of the glass: further out it slides off the middle */ g.add(m);
  return { group: g, view: { look: [0, 0.145, 0], from: [-0.17, 0.225, 0.85], high: 0.34 }, move: (_, t) => { m.rotation.y = Math.sin(t * 0.5) * 0.015; } };
};

/** a system at work: what is connected to what, the code behind it, and a line of steps along which the work goes by itself */
const NODES: [number, number, number][] = [[1150, 225, 34], [1030, 150, 20], [1270, 140, 22], [1290, 290, 20], [1040, 305, 22], [1150, 350, 16], [1160, 105, 14]], STEPS = [270, 412, 555, 698, 840];
const systemUI = (b: Brand) => canvas(1408, 820, (c) => {
  c.fillStyle = '#fffaf6'; c.fillRect(0, 0, 1408, 820); c.fillStyle = b.color; c.fillRect(0, 0, 150, 820);
  c.globalAlpha = 0.35; c.fillStyle = '#fff'; for (let i = 0; i < 6; i++) { c.beginPath(); c.roundRect(44, 70 + i * 92, 62, 62, 18); c.fill(); } c.globalAlpha = 1;
  c.fillStyle = '#efe3dc'; c.beginPath(); c.roundRect(950, 70, 400, 320, 26); c.roundRect(210, 540, 690, 210, 26); c.fill(); c.fillStyle = '#1b1420'; c.beginPath(); c.roundRect(950, 430, 400, 320, 26); c.fill();
  c.strokeStyle = b.color; c.lineWidth = 5; c.globalAlpha = 0.45; NODES.slice(1).forEach(([x, y]) => { c.beginPath(); c.moveTo(1150, 225); c.lineTo(x, y); c.stroke(); }); [[1, 6], [2, 3], [4, 5]].forEach(([i, j]) => { c.beginPath(); c.moveTo(NODES[i][0], NODES[i][1]); c.lineTo(NODES[j][0], NODES[j][1]); c.stroke(); }); c.globalAlpha = 1;
  NODES.forEach(([x, y, r], i) => { c.fillStyle = i ? '#fffaf6' : b.color; c.lineWidth = 7; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke(); });
  const q = seeded(19), tone = '#' + new T.Color(b.color).lerp(new T.Color('#ffffff'), 0.62).getHexString(); for (let i = 0; i < 9; i++) { let x = 985 + [0, 28, 56, 56, 28, 28, 56, 28, 0][i]; for (let k = 0; k < 3 && x < 1290; k++) { const w = 30 + q() * 90; c.fillStyle = [tone, '#e9d3c4', '#d2a55a'][Math.floor(q() * 3)]; c.fillRect(x, 462 + i * 29, Math.min(w, 1315 - x), 11); x += w + 14; } }
  c.strokeStyle = b.color; c.lineWidth = 8; c.globalAlpha = 0.3; c.beginPath(); c.moveTo(STEPS[0], 645); c.lineTo(STEPS[4], 645); c.stroke(); c.globalAlpha = 1;
  STEPS.forEach((x) => { c.fillStyle = '#fffaf6'; c.lineWidth = 7; c.beginPath(); c.roundRect(x - 38, 607, 76, 76, 20); c.fill(); c.stroke(); });
});
function pulses(b: Brand, wide: number, to: T.Object3D, z: number) {
  const k = wide / 1408, at = (x: number, y: number): V2 => [(x - 704) * k, (410 - y) * k], dot = new T.CircleGeometry(12 * k, 20), m = new T.MeshBasicMaterial({ color: b.color }), done = STEPS.map((x) => { const o = new T.Mesh(new T.PlaneGeometry(40 * k, 40 * k), m); o.position.set(...at(x, 645), z); to.add(o); return o; }), go = [0, 1, 2, 3, 4].map(() => { const o = new T.Mesh(dot, m); to.add(o); return o; });
  return (o: number, t: number) => { const w = (t * 0.55) % 6; done.forEach((x, i) => x.scale.setScalar(Math.max(0.001, o * (0.45 + 0.55 * smooth(i - 0.1, i + 0.25, w) * (1 - smooth(5.4, 5.9, w))))));
    go.forEach((x, i) => { if (!i) { x.position.set(...at(mix(STEPS[0], STEPS[4], clamp(w / 4)), 645), z); x.visible = w < 4; return; } const n = NODES[i], q = (t * 0.5 + i * 0.37) % 1; x.position.set(...at(mix(n[0], 1150, q), mix(n[1], 225, q)), z); x.scale.setScalar(0.7); }); };
}
type V2 = [number, number];

/** the screen on the wall */
const screen: Make = (b) => {
  const g = new T.Group(), Y = 0.75, dark = DARK();
  const mon = new T.Group(); mon.position.set(0, Y + 0.41, -0.12); g.add(mon);
  mon.add(box(0.98, 0.58, 0.024, dark, 0, 0, 0, 0.011));
  const ui = systemUI(b);
  const face = new T.Mesh(new T.PlaneGeometry(0.95, 0.553), new T.MeshBasicMaterial({ map: ui })); face.position.z = 0.0125; mon.add(face);
  const m = mark(b, 0.4); m.position.set(-0.1, 0.095, 0.014); mon.add(m);
  const run = pulses(b, 0.95, mon, 0.0135);
  return { group: g, move: (o, t) => run(o, t) };
};

/** the model of what will be built */
const model: Make = (b) => {
  const g = new T.Group(), Y = 0.8, card = WHITE(), glass = mat('#e9d9cf', { rough: 0.25, clear: 0.5 });
  const plan = canvas(1024, 640, (c) => { c.fillStyle = '#2f4a63'; c.fillRect(0, 0, 1024, 640); c.strokeStyle = 'rgb(255 255 255 / .16)'; for (let i = 0; i < 1024; i += 32) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 640); c.moveTo(0, i); c.lineTo(1024, i); c.stroke(); } c.strokeStyle = 'rgb(255 255 255 / .75)'; c.lineWidth = 3; [[60, 60, 240, 180], [60, 270, 150, 300], [730, 70, 220, 150], [780, 270, 170, 280]].forEach((q) => { c.strokeRect(...(q as [number, number, number, number])); c.strokeRect(q[0] + 24, q[1] + 24, q[2] - 48, q[3] - 48); }); });
  const sheet = box(1.25, 0.004, 0.78, mat('#ffffff', { map: plan, rough: 0.9 }), 0, Y + 0.003, 0.02, 0.001); sheet.rotation.y = 0.05; g.add(sheet);
  g.add(box(0.8, 0.035, 0.52, card, 0, Y + 0.022, 0, 0.006));
  const floors: { o: T.Object3D; y: number; at: number }[] = [], tower = (x: number, z: number, w: number, d: number, n: number, late: number, h = 0.03) => {
    for (let i = 0; i < n; i++) { const f = new T.Group(); f.add(box(w, h * 0.32, d, card, 0, h * 0.84, 0, 0.002), box(w * 0.93, h * 0.72, d * 0.93, glass, 0, h * 0.36, 0, 0.001)); f.position.set(x, 0, z); g.add(f); floors.push({ o: f, y: Y + 0.04 + i * h, at: late + (i / n) * 0.3 }); }
  };
  tower(-0.27, -0.12, 0.17, 0.17, 13, 0.05); tower(-0.05, -0.16, 0.15, 0.13, 8, 0.12); tower(0.27, -0.11, 0.18, 0.18, 10, 0.18); tower(0.11, -0.17, 0.12, 0.12, 6, 0.2); tower(0, 0.06, 0.56, 0.15, 2, 0.02);
  const sign = mark(b, 0.42, { solid: true, deep: 1.1 }); sign.position.set(0, Y + 0.215, 0.07); g.add(sign);
  [-0.36, -0.29, -0.2, 0.2, 0.29, 0.36].forEach((x, i) => g.add(rod(0.003, 0.003, 0.03, card, x, Y + 0.05, 0.2), mesh(new T.IcosahedronGeometry(0.02 + (i % 3) * 0.004, 2), mat('#7f9d79', { rough: 0.95 }), x, Y + 0.077, 0.2)));
  const roll = rod(0.025, 0.025, 0.6, mat('#fffdf9'), 0.72, Y + 0.026, 0.05); roll.rotation.set(Math.PI / 2, 0, 0.15); g.add(roll);
  const rule = box(0.3, 0.003, 0.035, BRASS(), -0.66, Y + 0.004, 0.28, 0.001); rule.rotation.y = 0.5; g.add(rule);
  return { group: g, move: (o, t) => { floors.forEach(({ o: f, y, at }) => { const k = smooth(at, at + 0.4, o); f.position.y = y - (1 - k) * 0.02; f.scale.setScalar(Math.max(0.001, k)); }); sign.scale.setScalar(Math.max(0.001, smooth(0.6, 1, o))); sign.rotation.y = (1 - o) * 2 + Math.sin(t * 0.7) * 0.12; } };
};

/** Newton's cradle: one ball moves the next */
const cradle: Make = (b) => {
  const g = new T.Group(), steel = STEEL(), line = mat('#d9d2cc', { rough: 0.6 }), Y = 0.075, TOP = 0.255, L = 0.142, R = 0.0165;
  g.add(box(0.27, Y, 0.17, hide(b), 0, Y / 2, 0, 0.01)); const m = mark(b, 0.115, { white: true, deep: 0.05 }); m.position.set(0, Y / 2, 0.0856); g.add(m);
  [-1, 1].forEach((s) => g.add(tube([[-0.115, Y, s * 0.062], [-0.115, TOP - 0.03, s * 0.062], [-0.112, TOP - 0.006, s * 0.062], [-0.09, TOP, s * 0.062], [0.09, TOP, s * 0.062], [0.112, TOP - 0.006, s * 0.062], [0.115, TOP - 0.03, s * 0.062], [0.115, Y, s * 0.062]], 0.0045, steel, 120)));
  const balls = [-2, -1, 0, 1, 2].map((i) => { const p = new T.Group(); p.position.set(i * R * 2, TOP, 0); p.add(mesh(new T.SphereGeometry(R, 48, 32), steel, 0, -L, 0)); [-1, 1].forEach((s) => { const a = new T.Vector3(0, 0, s * 0.062), c = new T.Vector3(0, -L + R * 0.8, 0), t = rod(0.0005, 0.0005, a.distanceTo(c), line, 0, 0, 0, 6); t.position.copy(a).lerp(c, 0.5); t.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), a.clone().sub(c).normalize()); p.add(t); }); g.add(p); return p; });
  return { group: g, view: { look: [0, 0.135, 0], from: [-0.24, 0.27, 0.83], high: 0.32 }, move: (_, t) => { const a = Math.sin(t * 4.1) * 0.62; balls[4].rotation.z = Math.max(0, a); balls[0].rotation.z = Math.min(0, a); const n = 0.012 * Math.sin(t * 8.2); [1, 2, 3].forEach((i) => { balls[i].rotation.z = n; }); } };
};

/** a case that opens on the money */
const caseOf: Make = (b) => {
  const g = new T.Group(), Y = 0.78, brass = BRASS(), skin = mat(b.color, { rough: 0.5, bump: leather(), clear: 0.15 }), felt = mat('#f8ead9', { rough: 0.95 });
  const W = 0.62, D = 0.42;
  const base = new T.Group(); base.position.set(0, Y, 0.02); g.add(base); base.add(box(W, 0.014, D, skin, 0, 0.008, 0, 0.006));
  base.add(box(W, 0.1, 0.014, skin, 0, 0.05, D / 2 - 0.007), box(W, 0.1, 0.014, skin, 0, 0.05, -D / 2 + 0.007), box(0.014, 0.1, D, skin, -W / 2 + 0.007, 0.05, 0), box(0.014, 0.1, D, skin, W / 2 - 0.007, 0.05, 0), box(W - 0.03, 0.01, D - 0.03, felt, 0, 0.02, 0));
  [-0.19, 0.19].forEach((x) => base.add(box(0.05, 0.03, 0.012, brass, x, 0.075, D / 2 + 0.004, 0.004)));
  // the handle: it hangs from two brass plates, in front of the case and clear of the table
  { const z = D / 2, ends = [-1, 1];
    base.add(tube([[-0.082, 0.072, z + 0.008], [-0.081, 0.052, z + 0.018], [-0.068, 0.034, z + 0.027], [-0.045, 0.028, z + 0.03], [0, 0.027, z + 0.031], [0.045, 0.028, z + 0.03], [0.068, 0.034, z + 0.027], [0.081, 0.052, z + 0.018], [0.082, 0.072, z + 0.008]], 0.0062, skin, 90));
    base.add(mesh(new T.CapsuleGeometry(0.0105, 0.078, 8, 20).rotateZ(Math.PI / 2), skin, 0, 0.0275, z + 0.031));
    ends.forEach((k) => base.add(box(0.03, 0.026, 0.006, brass, k * 0.082, 0.073, z + 0.002, 0.003), mesh(new T.TorusGeometry(0.0085, 0.0026, 10, 24).rotateY(Math.PI / 2), brass, k * 0.082, 0.07, z + 0.008), mesh(new T.CylinderGeometry(0.0112, 0.0112, 0.006, 24).rotateZ(Math.PI / 2), brass, k * 0.046, 0.0275, z + 0.031))); }
  const note = canvas(256, 128, (c) => { c.fillStyle = '#d7e2cf'; c.fillRect(0, 0, 256, 128); c.strokeStyle = '#5b7a5e'; c.lineWidth = 5; c.strokeRect(12, 12, 232, 104); c.beginPath(); c.arc(128, 64, 30, 0, 7); c.stroke(); c.lineWidth = 2; for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(26, 28 + i * 10); c.lineTo(80, 28 + i * 10); c.moveTo(176, 28 + i * 10); c.lineTo(230, 28 + i * 10); c.stroke(); } }),
    cash = mat('#ffffff', { map: note, rough: 0.9 }), band = mat(b.color, { rough: 0.8 });
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const h = i === 3 && j === 3 ? 0.035 : 0.062; base.add(box(0.134, h, 0.084, cash, -0.215 + i * 0.1435, 0.026 + h / 2, -0.145 + j * 0.0965, 0.002), box(0.026, h + 0.002, 0.0855, band, -0.215 + i * 0.1435, 0.026 + h / 2, -0.145 + j * 0.0965, 0.002)); }
  const lid = new T.Group(); lid.position.set(0, 0.1, -D / 2); base.add(lid); // it turns about its back edge
  const inner = new T.Group(); inner.position.z = D / 2; lid.add(inner);
  inner.add(box(W, 0.014, D, skin, 0, 0.05, 0, 0.006), box(W, 0.05, 0.014, skin, 0, 0.025, D / 2 - 0.007), box(W, 0.05, 0.014, skin, 0, 0.025, -D / 2 + 0.007), box(0.014, 0.05, D, skin, -W / 2 + 0.007, 0.025, 0), box(0.014, 0.05, D, skin, W / 2 - 0.007, 0.025, 0), box(W - 0.03, 0.006, D - 0.03, felt, 0, 0.04, 0));
  const m = mark(b, 0.42); m.rotation.x = Math.PI / 2; m.position.y = 0.0365; inner.add(m);
  const gold = mat('#e0b24d', { metal: 0.85, rough: 0.3 }); [[-0.5, 0.16, 7], [-0.44, 0.1, 4], [-0.52, 0.06, 10], [0.5, 0.14, 6], [0.55, 0.06, 9]].forEach(([x, z, n]) => { for (let i = 0; i < n; i++) g.add(rod(0.025, 0.025, 0.006, gold, x + Math.sin(i * 7) * 0.0015, Y + 0.004 + i * 0.0066, z, 28)); });
  return { group: g, move: (o) => { lid.rotation.x = -smooth(0.15, 0.95, o) * 1.86; } };
};

/** The signature, a made-up one: one line of the pen, drawn as in an SVG path, 350 wide and with its foot at 104. */
const SIGNATURE = 'M8 104 C30 72 52 22 66 9 C74 3 71 20 70 42 C69 70 70 96 77 101 C84 104 78 84 60 78 C44 73 28 76 32 80 C40 86 72 76 86 70 C95 66 92 97 99 97 C106 97 107 74 113 74 C119 74 116 96 122 96 C129 96 130 77 135 77 C141 77 139 95 146 95 C158 95 160 60 178 38 C190 24 212 24 211 50 C210 78 188 98 176 90 C162 80 176 44 208 44 C228 44 226 76 238 78 C248 80 250 66 260 66 C274 66 262 80 290 76 C312 73 330 64 352 54';
const signature = (size: number, x: number, z: number) => {
  const n = SIGNATURE.match(/[\d.]+/g)!.map(Number), at = (i: number) => new T.Vector3(x + n[i] * size, 0.0146, z + (n[i + 1] - 104) * size), way = new T.CurvePath<T.Vector3>();
  for (let i = 0; i + 7 < n.length; i += 6) way.add(new T.CubicBezierCurve3(at(i), at(i + 2), at(i + 4), at(i + 6)));
  way.arcLengthDivisions = 1200;
  return way;
};

/** the contract, and the pen that signs it */
const contract: Make = (b) => {
  const g = new T.Group(), Y = 0.75, brass = BRASS(), nib = BRASS();
  const flat = new T.Group(); flat.position.set(0, Y, 0.05); flat.rotation.x = 0.0; g.add(flat);
  flat.add(box(0.86, 0.008, 0.6, mat(b.color, { rough: 0.55, bump: leather() }), 0, 0.004, 0, 0.004));
  const text = canvas(900, 1240, (c) => {
    c.fillStyle = '#fffdf9'; c.fillRect(0, 0, 900, 1240); c.fillStyle = '#2a1a1a'; c.textAlign = 'center'; c.font = '700 50px Inter,Arial'; c.fillText('AGREEMENT', 450, 480);
    c.fillStyle = 'rgb(70 50 50 / .32)'; const r = seeded(5); for (let i = 0; i < 11; i++) c.fillRect(110, 550 + i * 38, i % 4 === 3 ? 300 + r() * 200 : 640 + r() * 40, 11);
    c.fillStyle = '#2a1a1a'; c.fillRect(110, 1130, 300, 3); c.fillRect(490, 1130, 300, 3);
  }), PW = 0.36, PH = 0.496;
  [0.09, -0.035].forEach((a, i) => { const s = box(PW, 0.002, PH, PAPER(), 0.01 * i, 0.0095 + i * 0.002, 0.004, 0.0009); s.rotation.y = a; flat.add(s); });
  const page = new T.Mesh(new T.PlaneGeometry(PW, PH).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: text, roughness: 0.9 })); page.position.y = 0.0136; page.receiveShadow = true; flat.add(page);
  const m = mark(b, 0.25, { deep: 0.012 }); /* printed: any height closes the thin gaps between the fingers */  m.rotation.x = -Math.PI / 2; m.position.set(0, 0.0142, -0.155); flat.add(m);
  const path = signature(0.0004, 0.004, 0.204), stroke = new T.Mesh(new T.TubeGeometry(path, 1100, 0.0009, 6), new T.MeshBasicMaterial({ color: '#1b2a6b' })), total = stroke.geometry.index!.count; stroke.castShadow = false; flat.add(stroke);
  const pen = new T.Group(), body = mat('#491017', { rough: 0.2, clear: 1 });
  const band = (y: number, r: number, high = 0.0035) => spin([[r - 0.002, y], [r, y + 0.0006], [r, y + high - 0.0006], [r - 0.002, y + high]], brass);
  pen.add(spin([[0.0002, 0], [0.0012, 0.004], [0.0042, 0.02], [0.0046, 0.024]], nib), band(0.0235, 0.0056), spin([[0.0046, 0.024], [0.0062, 0.032], [0.0078, 0.06], [0.0084, 0.09], [0.009, 0.13], [0.0084, 0.19], [0.0074, 0.2]], body),
    band(0.092, 0.0092), band(0.122, 0.0097), band(0.128, 0.0097, 0.002), spin([[0.0076, 0.198], [0.0078, 0.204], [0.0058, 0.21], [0, 0.212]], brass), box(0.0036, 0.056, 0.0022, brass, 0, 0.172, 0.0122, 0.001), box(0.0036, 0.004, 0.006, brass, 0, 0.198, 0.0098, 0.001), spin([[0, -0.0028], [0.002, -0.002], [0.0028, 0], [0.002, 0.002], [0, 0.0028]], brass, 0, 0.146, 0.0118));
  pen.scale.setScalar(1.45); flat.add(pen);
  const seal = new T.Group(); [0.036, 0.029].forEach((r) => seal.add(new T.Mesh(new T.RingGeometry(r - 0.0022, r, 64), new T.MeshBasicMaterial({ color: b.color })))); const sm = mark(b, 0.043, { deep: 0.02 }); seal.add(sm); seal.rotation.set(-Math.PI / 2, 0, 0.22); seal.position.set(-0.095, 0.0144, 0.165); flat.add(seal);
  const ink2 = spin([[0, 0], [0.035, 0], [0.035, 0.04], [0.02, 0.05], [0.02, 0.06], [0, 0.06]], mat('#1b1f3b', { rough: 0.15, clear: 1 }), 0.55, Y, -0.1); g.add(ink2);
  const cup = WHITE(); g.add(spin([[0, 0], [0.07, 0.004], [0.075, 0.01], [0, 0.008]], cup, -0.58, Y, 0.12), spin([[0, 0.01], [0.022, 0.01], [0.042, 0.06], [0.039, 0.06], [0.02, 0.016], [0, 0.016]], mat('#fbf6f1', { side: T.DoubleSide }), -0.58, Y, 0.12), rod(0.036, 0.036, 0.002, mat('#3a1c10', { rough: 0.15 }), -0.58, Y + 0.05, 0.12));
  const tip = new T.Vector3(), rest = new T.Vector3();
  let done = 0, last = 0;
  return { group: g, pen, move: (o, t) => {
    const d = Math.min(0.06, Math.max(0, t - last)); last = t;
    done = o > 0.9 ? Math.min(1.5, done + d / 3.6) : Math.max(0, done - d * 2); // it signs in its own time
    const p = clamp(done), way = smooth(0, 0.12, done) * (1 - smooth(1.04, 1.3, done));
    stroke.geometry.setDrawRange(0, Math.floor((total * smooth(0, 1, clamp((p - 0.12) / 0.88)) * 1) / 36) * 36);
    path.getPointAt(smooth(0, 1, clamp((p - 0.12) / 0.88)), tip);
    rest.set(0.045, 0.02, 0.05).add(tip);
    pen.position.lerpVectors(rest, tip, way);
    const s = smooth(1.22, 1.34, done); seal.visible = s > 0; seal.scale.setScalar(mix(2.4, 1, s)); (seal.children as T.Object3D[]).forEach((x) => { x.visible = s > 0.15; });
  } };
};

export const MAKE: Record<Kind, Make> = { cards, book, trophy, screen, model, cradle, case: caseOf, contract };
