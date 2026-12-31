/* Subsidiaries as a quiet film: the way to a deal, in one office at sunset. The camera travels, settles, holds a composed frame, and goes on;
   each thing it stops at belongs to a company. Nothing turns round a middle: everything lies where it would lie, and has a shot of its own.
   story.ts: who has which thing, and the settings. things.ts: the things. hand.ts: the hand that signs. lens.ts: focus, shade and film.
   Styles: app/film.css, on top of app/ring.css. Everything stops with the signal, when the page is left. */
import * as T from 'three';
import { clamp, mix, smooth } from '../../hero/hand';
import { motion } from '../../motion-config';
import { light as iphone } from '../../iphone';
import { play } from '../../scene';
import { solids, type Mark } from '../arm';
import { scrolled } from '../ring';
import { hand, type HandData, type Pose } from './hand';
import { lens as makeLens } from './lens';
import { BRASS, DARK, WALNUT, box, canvas, chair, grain, mat, mesh, plant, rod, seeded } from './parts';
import { LOOK, type Kind } from './story';
import { MAKE } from './things';

export type Company = { id: string; color: string; kind: Kind };
export const upright = matchMedia('(max-width: 1100px) and (max-aspect-ratio: 1/1)'); // as in ring.css

/** The section holds a .ring-stage with a canvas. companies: in the order of the story. picked: which one is read now. pick: a swipe takes the next.
    Null without WebGL. lost: the graphics gave up later on. */
type Options = { companies: Company[]; picked: () => number; pick: ((i: number) => void) | null; signal: AbortSignal; lost: () => void };

const TOP = 0.76, L = -6, R = 6, BACK = 3.6, GLASS = -3.4, HIGH = 3.2;
/** the end of the day: what the sky and the city look like, and how strong each light is */
const LIGHT = { sky: ['#454d7c', '#c67d8c', '#ffc48c'], glow: '#ffe0a0', city: '#4a3550', far: '#93607a', lit: 0.3, bright: 1.15, sun: '#ff9a56', power: 5.4, from: [-9, 3.7, -10], cool: '#b99ab8', fill: 0.75, env: 1.0, key: '#ffe9d2', keys: 1, room: 1, dots: 3.2 };
type V = [number, number, number];
/** eye and what it looks at, the lens (degrees), the slow move while it holds, and where the light on the thing comes from */
type Shot = { eye: V; at: V; lens: number; drift: V; key: V; soft?: number; dim?: number };
/** where everything stands: the large things in the room, the others along the table */
const PLACE: Record<Kind, { x: number; y: number; z: number; turn?: number; big?: number }> = {
  book: { x: L + 0.2, y: 0, z: 0.4, turn: Math.PI / 2 }, screen: { x: 5.6, y: 1.55 - 1.16 * 2.4, z: -0.3, turn: -Math.PI / 2, big: 2.4 },
  cards: { x: -2.37, y: TOP, z: 0.12 }, case: { x: -1.59, y: TOP - 0.78, z: 0.02, turn: 0.32 }, trophy: { x: -0.84, y: TOP, z: 0.12 },
  contract: { x: 0.03, y: TOP - 0.75, z: 0.27 }, cradle: { x: 0.93, y: TOP, z: -0.4 }, model: { x: 1.93, y: TOP - 0.8, z: -0.05 },
};
/** the shots. The small things bring their own: things.ts, view */
const SHOT: Partial<Record<Kind | 'open', Shot>> = {
  open: { eye: [-4.7, 1.62, 2.75], at: [1.5, 1.12, -1.1], lens: 44, drift: [0.7, -0.1, -0.25], key: [-0.5, 2.4, 1.2], soft: 0.5 },
  book: { eye: [-4.32, 1.27, 1.42], at: [-5.68, 1.16, 0.4], lens: 26, drift: [-0.12, -0.02, -0.12], key: [1.5, 0.8, -0.7] },
  screen: { eye: [2.35, 1.36, 0.62], at: [5.9, 1.5, -0.3], lens: 33, drift: [0.25, 0.02, -0.06], key: [-2, 1.4, 1.3] },
  model: { eye: [2.53, 0.98, 1.5], at: [1.93, 0.965, 0], lens: 31, drift: [-0.16, 0.02, -0.08], key: [-1.1, 1.0, 1.5], dim: 1.35 },
  case: { eye: [-0.87, 1.38, 1.42], at: [-1.59, 0.97, 0.0], lens: 30, drift: [-0.08, -0.07, -0.1], key: [-0.9, 1.4, 1.2] },
  contract: { eye: [-0.2, 1.28, 1.14], at: [0.09, 0.765, 0.37], lens: 40, drift: [0.05, -0.09, -0.1], key: [-1.0, 1.1, -0.2], soft: 0.45, dim: 0.62 },
};

/** the room: walls, glass and the city behind it, the table and its chairs */
function room(scene: T.Scene) {
  const r = seeded(77), light = LIGHT, walnut = WALNUT(), brass = BRASS(), dark = DARK(), bronze = mat('#33261f', { metal: 0.6, rough: 0.42 }),
    panel = mat('#ffffff', { map: canvas(1024, 1024, (c) => { for (let y = 0; y < 1024; y += 64) grain(c, 0, y, 1024, 65, '#6e4530', '#24110a', r, 22); }), rough: 0.5, clear: 0.15 }), plaster = mat('#cdb6a6', { rough: 0.95 }), W = R - L, D = BACK - GLASS;
  const boards = canvas(2048, 2048, (c) => { const tones = ['#6f4a33', '#674430', '#785138', '#6b4731', '#5f3e2b']; for (let y = 0; y < 16; y++) for (let x = -1; x < 3; x++) { c.save(); c.translate(x * 1024 + ((y * 397) % 1024), y * 128); grain(c, 1.5, 1.5, 1021, 125, tones[Math.floor(r() * 5)], '#26120a', r, 16); c.restore(); } }, [3.4, 2]);
  const floor = mesh(new T.PlaneGeometry(W, D).rotateX(-Math.PI / 2), mat('#ffffff', { map: boards, rough: 0.42, clear: 0.2 }), 0, 0, (BACK + GLASS) / 2); scene.add(floor);
  const rug = mesh(new T.BoxGeometry(7.2, 0.012, 3.7), mat('#4a1a20', { rough: 1, bump: canvas(256, 256, (c) => { for (let i = 0; i < 9000; i++) { const v = 90 + r() * 120; c.fillStyle = `rgb(${v} ${v} ${v})`; c.fillRect(r() * 256, r() * 256, 3, 3); } }, [30, 16]) }), 0, 0.006, 0); scene.add(rug);
  scene.add(box(W, 0.2, D + 0.4, plaster, 0, HIGH + 0.1, (BACK + GLASS) / 2, 0.01)); // ceiling
  // solid walls, panelled in walnut
  const wall = (w: number, x: number, z: number, turn: number) => {
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = turn; scene.add(g);
    g.add(box(w, HIGH, 0.1, dark, 0, HIGH / 2, -0.06, 0.002));
    const n = Math.round(w / 1.2), s = w / n;
    for (let i = 0; i < n; i++) { const b = box(s - 0.014, HIGH - 0.17, 0.03, panel, (i + 0.5) * s - w / 2, HIGH / 2 + 0.055, 0.005, 0.004), uv = b.geometry.attributes.uv; const du = r() * 0.6; for (let k = 0; k < uv.count; k++) { const u = uv.getX(k); uv.setXY(k, uv.getY(k) * 0.9, du + u * 0.35); } g.add(b); }
    g.add(box(w, 0.1, 0.045, dark, 0, 0.05, 0.01, 0.003));
  };
  wall(D, L, (BACK + GLASS) / 2, Math.PI / 2); wall(D, R, (BACK + GLASS) / 2, -Math.PI / 2); wall(W, 0, BACK, Math.PI);
  // glass from floor to ceiling
  scene.add(box(W, 0.12, 0.2, bronze, 0, 0.06, GLASS, 0.004), box(W, 0.16, 0.2, bronze, 0, HIGH - 0.08, GLASS, 0.004));
  for (let i = 0; i <= 8; i++) scene.add(box(0.055, HIGH, 0.16, bronze, L + (i * W) / 8, HIGH / 2, GLASS, 0.004));
  // the table, and those who will sit at it
  scene.add(box(5.5, 0.055, 1.55, walnut, 0, TOP - 0.0275, 0, 0.02), box(5.3, 0.05, 1.35, dark, 0, TOP - 0.08, 0, 0.01)); [-1.75, 1.75].forEach((x) => scene.add(box(0.12, TOP - 0.1, 1.0, dark, x, (TOP - 0.1) / 2, 0, 0.02), box(0.5, 0.04, 1.1, bronze, x, 0.03, 0, 0.01)));
  const seat = (x: number, z: number, turn: number) => { const c = chair('#5a3a2c'); c.position.set(x, 0.01, z); c.rotation.y = turn; scene.add(c); };
  seat(-1.25, -1.2, 0.08); seat(-0.35, -1.18, -0.1); seat(0.55, -1.22, 0.05); seat(-2.35, 1.2, Math.PI + 0.2); seat(3.2, 0.1, -Math.PI / 2 + 0.2);
  // a line of light over the table
  const glow = new T.MeshBasicMaterial({ color: new T.Color('#ffd9a6').multiplyScalar(1 + light.room * 2) });
  scene.add(box(3.6, 0.03, 0.05, brass, 0, 2.02, -0.1, 0.006)); const strip = new T.Mesh(new T.BoxGeometry(3.54, 0.006, 0.036), glow); strip.position.set(0, 2.002, -0.1); scene.add(strip); [-1.5, 1.5].forEach((x) => scene.add(rod(0.004, 0.004, HIGH - 2.03, brass, x, (HIGH + 2.03) / 2, -0.1, 10)));
  [-1.2, 1.2].forEach((x) => { const p = new T.PointLight('#ffcf96', 1.5 * light.room, 6, 1.8); p.position.set(x, 1.92, -0.1); scene.add(p); });
  const tree = plant(2.3, 12); tree.position.set(4.9, 0, -2.6); scene.add(tree);
  scene.background = new T.Color(light.far).lerp(new T.Color(light.city), 0.5); // the streets, below what is drawn
  // the city: a far and a near row, so that they move against each other, and lamps that the lens turns into discs
  const city = (tone: string, sky: boolean, tall: number, wide: number) => canvas(4096, 1024, (c) => {
    if (sky) { const s = c.createLinearGradient(0, 0, 0, 640); light.sky.forEach((q, i) => s.addColorStop(i / 2, q)); c.fillStyle = s; c.fillRect(0, 0, 4096, 1024); const g = c.createRadialGradient(1250, 560, 10, 1250, 560, 900); g.addColorStop(0, light.glow); g.addColorStop(1, light.glow + '00'); c.globalAlpha = 0.85; c.fillStyle = g; c.fillRect(0, 0, 4096, 1024); c.globalAlpha = 1;
      c.fillStyle = light.sky[1]; for (let i = 0; i < 46; i++) { c.globalAlpha = 0.05 + r() * 0.09; c.beginPath(); c.ellipse(r() * 4096, 120 + r() * 330, 200 + r() * 420, 5 + r() * 16, 0, 0, 7); c.fill(); } c.globalAlpha = 1; }
    for (let x = -30; x < 4096;) {
      const bw = wide * (0.5 + r()), bh = tall * (0.3 + r() * r() * 1.5), y = 640 - bh; if (!sky && r() < 0.34) { x += bw * 1.5; continue; }
      const g = c.createLinearGradient(x, 0, x + bw, 0); g.addColorStop(0, tone); g.addColorStop(1, '#' + new T.Color(tone).lerp(new T.Color(light.sky[2]), sky ? 0.1 : 0.05).getHexString()); c.fillStyle = g; c.fillRect(x, y, bw, 1024);
      const sx = sky ? 11 : 17, sy = sky ? 15 : 24; for (let q = y + 14; q < 1010; q += sy) for (let k = x + 8; k < x + bw - sx * 0.7; k += sx) { const on = r() < light.lit; c.globalAlpha = on ? 0.55 + r() * 0.45 : 0.1; c.fillStyle = on ? (r() > 0.25 ? '#ffd58a' : '#fff1d6') : '#fff'; c.fillRect(k, q, sx * 0.5, sy * 0.45); } c.globalAlpha = 1; x += bw + r() * 14;
    }
  });
  const back = new T.Mesh(new T.CylinderGeometry(62, 62, 46, 64, 1, true, Math.PI / 2, Math.PI), new T.MeshBasicMaterial({ map: city(light.far, true, 200, 90), color: new T.Color().setScalar(light.bright), side: T.BackSide })); back.position.set(0, 6, 0); scene.add(back);
  const front = new T.Mesh(new T.CylinderGeometry(38, 38, 28, 64, 1, true, Math.PI / 2, Math.PI), new T.MeshBasicMaterial({ map: city(light.city, false, 330, 190), transparent: true, alphaTest: 0.4, side: T.BackSide })); front.position.set(0, -3, 0); scene.add(front);
  { const n = 170, m = new T.InstancedMesh(new T.CircleGeometry(0.11, 10), new T.MeshBasicMaterial(), n), q = new T.Matrix4(), at = (_: number) => { const a = (r() - 0.5) * 2.7; return q.makeRotationY(-a).setPosition(Math.sin(a) * 36, -6 + r() ** 1.6 * 10, -Math.cos(a) * 36); }, c = new T.Color(), tones = ['#ffb35c', '#ffd9a0', '#ff7d4a', '#fff0d8', '#8fb4ff']; for (let i = 0; i < n; i++) { m.setMatrixAt(i, at(i)); m.setColorAt(i, c.set(tones[Math.floor(r() * 5)]).multiplyScalar(light.dots * (0.5 + r()))); } m.computeBoundingSphere(); scene.add(m); }
}

/** How a hand holds a pen: the thumb and the index finger press it from two sides, the middle finger carries it, the other two lie on the paper.
    x: along the fingers. y: the back of the hand. at: the hand from the point of the pen, in millimetres of the hand. pen: the way the pen stands.
    These belong together: they were worked out so that the skin touches the pen and does not go through it. */
const WRITE: Pose & Record<'x' | 'y' | 'at' | 'pen', V> = { f: [[23.3, 64.3, 15.1, -10], [54.3, 33.2, 13.5, 6.8], [57.8, 85.2, 38, 5.6], [70.6, 85.6, 38.4, 1.3]], t: [-65.1, -26, -47.5, -12, -12], w: [16.8, -3.3, -5.9],
  x: [-0.8512, -0.0119, -0.5247], y: [0.3725, 0.6905, -0.62], at: [41.42, 16.05, 14.73], pen: [0.245, 0.9693, -0.0211] };

const UP = new T.Vector3(0, 1, 0), FRONT = new T.Vector3(0, 0, 1);
const MOVES: Kind[] = ['cradle', 'contract'];
export async function createFilm(section: HTMLElement, { companies, picked, pick, signal, lost }: Options) {
  const [drawings, shape] = await Promise.all(['/assets/company-marks.json', '/assets/film/hand.json'].map(async (file) => { const answer = await fetch(file, { signal }); if (!answer.ok) throw new Error(file); return answer.json(); })) as [Record<string, Mark>, HandData];
  if (signal.aborted) return null;
  const cv = section.querySelector('canvas')!, light = LIGHT, N = companies.length, small = iphone();
  let gl: T.WebGLRenderer;
  try { gl = new T.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' }); } catch { return null; }
  gl.toneMapping = T.NoToneMapping; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(), eye = new T.PerspectiveCamera(30, 1, 0.05, 90);
  room(scene);
  const brands = companies.map((c) => ({ color: c.color, ink: drawings[c.id].ink ?? c.color, parts: solids(drawings[c.id]) })), shots = new Map<Kind, Shot>();
  const things = companies.map(({ kind }, i) => {
    const x = MAKE[kind](brands[i]), p = PLACE[kind], view = x.view, put = (q: V): V => [q[0] + p.x, q[1] + p.y, q[2] + p.z];
    x.group.position.set(p.x, p.y, p.z); x.group.rotation.y = p.turn ?? 0; x.group.scale.setScalar(p.big ?? 1); scene.add(x.group);
    if (view) { const d = Math.hypot(...view.from.map((v, j) => v - view.look[j])); shots.set(kind, { eye: put(view.from), at: put(view.look), lens: (Math.atan(view.high / 2 / d) * 360) / Math.PI, drift: [-0.05 * d, -0.02 * d, -0.09 * d], key: [-0.6, 0.72, 0.55], soft: clamp(d / 1.3, 0.3, 1) }); }
    else shots.set(kind, SHOT[kind]!);
    return { ...x, kind, on: 0 };
  });
  // the hand, and how it lies round the pen
  const at_ = things.findIndex((x) => x.pen), signing = things[at_], UNIT = 0.0037, writer = hand(shape, companies[at_].color, 0.0012), X = new T.Vector3(...WRITE.x), Y = new T.Vector3(...WRITE.y), from_ = new T.Vector3(...WRITE.at).multiplyScalar(UNIT), way = new T.Quaternion(), stand = new T.Quaternion().setFromUnitVectors(UP, new T.Vector3(...WRITE.pen).normalize()), sway = new T.Quaternion();
  Y.addScaledVector(X, -X.dot(Y)).normalize(); way.setFromRotationMatrix(new T.Matrix4().makeBasis(X, Y, X.clone().cross(Y)));
  writer.group.scale.setScalar(UNIT); writer.pose(WRITE); signing.pen!.parent!.add(writer.group); signing.pen!.scale.setScalar(0.88);

  /* light: the low sun through the glass, the sky, and one lamp that is moved from shot to shot, as on a set */
  const sun = new T.DirectionalLight(light.sun, light.power), sky = new T.DirectionalLight(light.cool, light.fill), key = new T.SpotLight(light.key, 1, 0, 0.42, 0.9, 2);
  sun.position.set(...(light.from as V)); sun.castShadow = true; sun.shadow.mapSize.setScalar(upright.matches ? 2048 : 4096); Object.assign(sun.shadow.camera, { left: -8.5, right: 8.5, top: 6.5, bottom: -6.5, near: 1, far: 30 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.012; sun.shadow.radius = 3; sun.shadow.autoUpdate = false; sun.shadow.needsUpdate = true;
  sky.position.set(1, 4, -6); key.castShadow = true; key.shadow.mapSize.setScalar(1024); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.006; key.shadow.radius = 6; Object.assign(key.shadow.camera, { near: 0.2, far: 9 });
  scene.add(sun, sun.target, sky, key, key.target, new T.HemisphereLight(light.cool, '#7a4a38', light.fill * 0.9));
  things.forEach((x) => x.move(x.kind === 'book' ? 0.32 : 1, 0)); scene.updateMatrixWorld(true);
  { // what shines shows this room
    const pm = new T.PMREMGenerator(gl), lift = new T.AmbientLight('#fff1e6', 0.7), cube = new T.WebGLCubeRenderTarget(256, { type: T.UnsignedByteType }), six = new T.CubeCamera(0.1, 80, cube); six.position.set(0.3, 1.5, 0.6); writer.group.visible = false; scene.add(lift, six); six.update(gl, scene); scene.remove(lift, six); writer.group.visible = true;
    scene.environment = pm.fromCubemap(cube.texture).texture; scene.environmentIntensity = light.env; cube.dispose(); pm.dispose(); sun.shadow.needsUpdate = true;
  }
  // glass throws no shade into corners: it says so in the picture's fourth number
  scene.traverse((x) => { if (!x.userData.clear) return; const m = (x as T.Mesh).material as T.Material; Object.assign(m, { blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.ZeroFactor }); });
  const film = makeLens(gl, scene, eye, upright.matches, small), u = film.u;
  signal.addEventListener('abort', () => film.dispose());

  const mouse = { x: 0, y: 0, nx: 0, ny: 0 };
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5; } }, { signal });
  let down: { x: number; y: number } | null = null; // a swipe to the side takes the next company
  cv.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; }, { signal });
  cv.addEventListener('pointercancel', () => { down = null; }, { signal });
  cv.addEventListener('pointerup', (e) => { if (!down || (e.pointerType !== 'mouse' && !motion.touchClicks)) return; const x = e.clientX - down.x, y = e.clientY - down.y; down = null; if (Math.abs(x) > 36 && Math.abs(x) > Math.abs(y) && section.classList.contains('is-open')) pick?.((picked() + (x < 0 ? 1 : N - 1)) % N); }, { signal });

  /* The camera's state is ten numbers: eye, which way it looks (round, up) and how far, picture height at the subject, 1/focus, how far the subject stands aside, softness. A trip takes them
     from where they are, with the speed they have, to the next shot, and arrives without speed: also when it is interrupted on the way. */
  const aim_ = (e: number[], a: number[]) => { const x = a[0] - e[0], y = a[1] - e[1], z = a[2] - e[2], d = Math.hypot(x, y, z); return [Math.atan2(x, -z), Math.asin(y / d), d]; }, near = (a: number, b: number) => a + Math.round((b - a) / (Math.PI * 2)) * Math.PI * 2;
  const shot = (i: number) => (i < 0 ? SHOT.open! : shots.get(companies[i].kind)!), state = (i: number) => { const s = shot(i), d = Math.hypot(...s.eye.map((v, k) => v - s.at[k])); return [...s.eye, ...aim_(s.eye, s.at), 2 * d * Math.tan((s.lens * Math.PI) / 360), 1 / d, i < 0 ? 0 : 1, s.soft ?? 1]; };
  const lampOf = (i: number) => { const s = shot(i); return [...s.at.map((v, k) => v + s.key[k]), s.dim ?? 1]; };
  let W = 1, H = 1, last = 0, first = true, on = -2, now: number[] = [], speed: number[] = [], from: number[] = [], v0: number[] = [], to: number[] = [], lamp0: number[] = [], lamp: number[] = [], lamp1: number[] = [], t0 = 0, long = 1, rise = 0, slow = 0, seen = 0, lastAim = 0, inside = false;
  const p = new T.Vector3(), l = new T.Vector3(), side = new T.Vector3();
  const path = (a: number, v: number, b: number, q: number, T_: number) => { const x = clamp(q), d = b - a, m = v * T_; return a + m * x + (10 * d - 6 * m) * x ** 3 + (-15 * d + 8 * m) * x ** 4 + (6 * d - 3 * m) * x ** 5; };
  const depart = (i: number, s: number, jump: boolean) => {
    to = state(i); lamp1 = lampOf(i); on = i; t0 = s;
    if (jump) { from = [...to]; v0 = to.map(() => 0); lamp0 = [...lamp1]; long = 0.01; rise = 0; return; }
    from = [...now]; to[3] = near(to[3], from[3]); v0 = [...speed]; lamp0 = [...lamp]; const d = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    long = clamp(1.7 + d * 0.33 + Math.abs(to[3] - from[3]) * 0.62, 2.3, 4.6) / LOOK.pace; rise = Math.max(0, 1.62 - (from[1] + to[1]) / 2) * smooth(1, 3, d); // over the chairs, not through them
  };
  /* how many points the picture has: it starts in the middle, goes up a step while the machine keeps up without effort, and down when it does not; a step that was too much is not tried again */
  const own = devicePixelRatio, SHARP = upright.matches ? small ? [Math.min(own, 1.5), Math.min(own, 1.75)] : [Math.min(own, 1.5), Math.min(own, 1.75), Math.min(own, 2), Math.min(own, 2.5)] : [Math.min(own, 0.85), Math.min(own, 1.1), Math.min(Math.max(own, 1.25), 1.5), Math.min(Math.max(own * 1.25, 1.5), 1.9)];
  let level = small ? 1 : 2, most = 3, wait = 0; key.shadow.autoUpdate = false;
  const size = () => { W = cv.clientWidth || 1; H = cv.clientHeight || 1; const r = SHARP[level]; gl.setPixelRatio(r); gl.setSize(W, H, false); film.size(W * r, H * r); eye.aspect = W / H; };

  play({ section, canvas: cv, gl, scenes: [scene], signal, lost, size,
    draw: (t) => {
      const { travel, ring: aim } = scrolled(section, N); if (travel <= 0) return false;
      // the camera leaves as soon as the page does, both ways: the way down has nothing of its own to show
      if (Math.abs(aim - lastAim) > 0.0005 || first) { inside = first ? aim > 0.5 : aim > lastAim ? aim > 0.06 : aim > 0.94; lastAim = aim; }
      section.classList.toggle('is-open', inside);
      if (!first && small && t - last < 30 && on === (inside ? picked() : -1) && t / 1000 - t0 > long * 1.2) return true; // iPhones: 30 pictures a second once the camera has arrived
      if (!first && t - last < 11) return true; // screens of 120 and more pictures a second get 60: nobody sees the difference, the fan does
      const s = t / 1000, dt = first ? 0 : Math.min(0.1, (t - last) / 1000), ease = (v: number) => (first ? 1 : 1 - Math.exp(-dt * v)), tall = upright.matches, want = inside ? picked() : -1;
      if (first || on === -2) depart(want, s, true); else if (want !== on) depart(want, s, false);
      const q = (s - t0) / long, still = Math.max(0, s - t0 - long * 0.96), hold = 1 - Math.exp(-((still / 7) ** 2)), before = now, D = shot(on).drift;
      now = to.map((b, k) => path(from[k], v0[k], b, k === 7 ? (s - t0) / (long * 1.16) : k > 2 && k < 6 ? (s - t0) / (long * 0.95) : q, long));
      now[1] += 16 * rise * clamp(q) ** 2 * (1 - clamp(q)) ** 2; { const [yaw, up, far] = [now[3], now[4], now[5]]; l.set(now[0] + Math.sin(yaw) * Math.cos(up) * far, now[1] + Math.sin(up) * far, now[2] - Math.cos(yaw) * Math.cos(up) * far); for (let k = 0; k < 3; k++) now[k] += D[k] * hold; const a = aim_(now, [l.x, l.y, l.z]); now[3] = near(a[0], yaw); now[4] = a[1]; now[5] = a[2]; }
      speed = before.length && dt > 0.001 ? now.map((v, k) => clamp((v - before[k]) / dt, -4, 4)) : now.map(() => 0);
      if (first || q < 0.02 && long < 0.1) speed.fill(0);
      lamp = lamp1.map((b, k) => mix(lamp0[k], b, smooth(0, 1, q)));
      mouse.nx += (mouse.x * LOOK.follow - mouse.nx) * ease(1.8); mouse.ny += (mouse.y * LOOK.follow - mouse.ny) * ease(1.8);
      section.classList.toggle('is-moving', q <= 0.72 && on >= 0);
      things.forEach((x, i) => { const near = i === on; // a thing starts when the camera is there, not on the way
        x.on += clamp((near && q > 0.86 ? 1 : 0) - x.on, -dt * 0.9, dt * 0.75);
        if (x.kind === 'contract') x.move(x.on, s); else if (x.kind === 'screen' || x.view) x.move(1, s); });
      // the hand goes with the pen
      { const pen = signing.pen!, enter = smooth(0, 0.62, signing.on); writer.group.visible = pen.visible = enter > 0.001; pen.position.addScaledVector(X, -0.75 * (1 - enter));
        sway.setFromAxisAngle(FRONT, Math.sin(s * 9) * 0.012 * enter); pen.quaternion.multiplyQuaternions(sway, stand); writer.group.quaternion.multiplyQuaternions(sway, way); writer.group.position.copy(from_).applyQuaternion(sway).add(pen.position); }
      if (first) sun.shadow.needsUpdate = true;

      p.set(now[0], now[1], now[2]);
      const back = p.distanceTo(l), narrow = tall ? Math.max(1.2, 0.98 / eye.aspect) : Math.max(1, 1.5 / eye.aspect);
      side.subVectors(l, p).cross(UP).normalize(); p.addScaledVector(side, mouse.nx * back * 0.09 + Math.sin(s * 0.63) * 0.0022 * back); p.y += -mouse.ny * back * 0.05 + Math.sin(s * 0.83 + 1) * 0.0018 * back;
      eye.position.copy(p); eye.lookAt(l); eye.fov = clamp((Math.atan((now[6] * (now[8] < 0.5 && tall ? 1.05 : narrow)) / 2 / back / LOOK.size) * 360) / Math.PI, 5, 78);
      const beside = !tall && W > 1100 && document.documentElement.classList.contains('aside') ? 0.075 : 0;
      eye.setViewOffset(W, H, tall ? 0 : (beside - 0.2 * now[8]) * W, tall ? 0.17 * now[8] * H : -0.01 * H, W, H);
      key.position.set(lamp[0], lamp[1], lamp[2]); key.target.position.copy(l); const kd = key.position.distanceTo(l); key.intensity = 2.5 * lamp[3] * light.keys * kd * kd; key.angle = clamp(Math.atan((now[6] * 0.95) / kd), 0.25, 0.75);
      (key.shadow as T.SpotLight['shadow'] & { intensity: number }).intensity = clamp(0.85 * LOOK.shadow);
      u.focus.value = now[7]; u.wide.value = 0.034 * now[9] * LOOK.blur; u.time.value = s;
      // the lamp's shadow is drawn again only when the lamp or the thing under it moves
      key.shadow.needsUpdate = first || q < 1.2 || (on >= 0 && MOVES.includes(companies[on].kind));
      film.render();
      if (small) { // iPhones: only the camera's way counts, and fewer points come after it, not on it. 33 between two pictures is what Low Power Mode gives, and is no reason
        if (!first && q < 1.1) { if (t - last < 400) { seen++; slow += t - last; } } else { if (seen > 20 && slow / seen > 38 && level > 0) { level--; size(); film.render(); } seen = slow = 0; }
      } else if (!first && t - last < 400) {
        seen++; slow += t - last; const away = q < 1.1;
        if (seen === 40 || (seen === 12 && slow > 600)) { const each = slow / seen; seen = slow = 0;
          if (each > 27 && level > 0) { most = level - 1; level = Math.max(0, level - (each > 50 ? 2 : 1)); size(); wait = 0; } else if (each < 18.5 && !away) { if (++wait > 1 && level < most) { level++; size(); wait = 0; } } else wait = 0; }
      }
      first = false; last = t;
      return true;
    } });
  return true;
}
