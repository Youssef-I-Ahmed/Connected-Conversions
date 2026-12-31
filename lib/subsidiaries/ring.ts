/* Subsidiaries as eight arms. They reach in from both sides, each with its company's mark on the sleeve; with one scroll every
   hand takes the arm of the next, and the eight are one ring. The company that is being read comes to the front of it.
   Styles: app/ring.css. Everything stops with the signal, when the page is left. */
import * as T from 'three';
import { clamp, mix, smooth } from '../hero/hand';
import { pageTop } from '../hero/stops';
import { passHeader, play } from '../scene';
import { arm, shapes, sign, solids, type Mark } from './arm';

/** color: the sleeve. ink: the mark on it. */
export type Company = { id: string; color: string; ink: string };

const N = 8,
  TURN = Math.PI * 2,
  RADIUS = 122, // of the ring: wide enough for the mark in the middle to have nothing behind it or over it
  SIDE = 2 * RADIUS * Math.tan(Math.PI / N), // each arm lies along one of its eight sides
  RISE = 19, // and climbs over the next
  REACH = 52, // from the wrist to the fingertips
  BIG = 1.16; // the arms in the first scene

/* The way down the section: first the arms become a ring, then a shorter piece for each next company. As in ring.css, in svh. */
const FIRST = 110,
  EACH = 60;

/** How far the page is. ring: 0 to 1 while it closes. company: 0 at the first one, 1 at the second… */
export function scrolled(section: HTMLElement, count: number) {
  const travel = section.offsetHeight - section.querySelector<HTMLElement>('.ring-stage')!.offsetHeight,
    way = (-section.getBoundingClientRect().top / Math.max(1, travel)) * (FIRST + EACH * (count - 1));
  return { travel, ring: clamp(way / FIRST), company: (way - FIRST) / EACH };
}

/** Where the page rests: the arms, then the companies one by one. */
export function resting(section: HTMLElement, count: number) {
  const stage = section.querySelector<HTMLElement>('.ring-stage')!;
  if (getComputedStyle(stage).position !== 'sticky') return [];
  const from = pageTop(section),
    unit = (section.offsetHeight - stage.offsetHeight) / (FIRST + EACH * (count - 1));
  return [{ y: from }, ...Array.from({ length: count }, (_, i) => ({ y: from + (FIRST + EACH * i) * unit, t: i ? 0.95 : 2.2, slow: !i }))];
}

/** What the arms are lit by and what shines on them: a pale room with a few windows. */
function room(gl: T.WebGLRenderer) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const x = c.getContext('2d')!,
    sky = x.createLinearGradient(0, 0, 0, 512);
  ([[0, '#fff'], [0.45, '#eadfde'], [0.56, '#b39c9c'], [1, '#6a5054']] as const).forEach(([at, tone]) => sky.addColorStop(at, tone));
  x.fillStyle = sky;
  x.fillRect(0, 0, 1024, 512);
  ([[60, 50, 280, 60, '#fff'], [420, 10, 60, 220, '#fff'], [620, 80, 320, 34, '#fff'], [500, 60, 80, 190, '#52333a'], [0, 196, 340, 30, '#6b4048'], [720, 200, 200, 30, '#5b343c']] as const).forEach(([a, b, w, h, tone]) => {
    x.fillStyle = tone;
    x.fillRect(a, b, w, h);
  });
  const picture = new T.CanvasTexture(c);
  picture.mapping = T.EquirectangularReflectionMapping;
  picture.colorSpace = T.SRGBColorSpace;
  const pmrem = new T.PMREMGenerator(gl),
    light = pmrem.fromEquirectangular(picture).texture;
  picture.dispose();
  pmrem.dispose();
  return light;
}

/** section: the long box. Its .ring-stage sticks, and holds the canvas, the title and the words.
    picked: which company is read now. pick: the visitor touched an arm, or swiped; null when only the scroll counts. Null without WebGL. lost: the graphics gave up later on. */
export async function createRing(
  section: HTMLElement,
  companies: Company[],
  { picked, pick, signal, lost }: { picked: () => number; pick: ((i: number) => void) | null; signal: AbortSignal; lost: () => void },
) {
  const stage = section.querySelector<HTMLElement>('.ring-stage')!,
    texts = section.querySelectorAll<HTMLElement>('.ring-label, .ring-list, .ring-dots'),
    title = section.querySelector<HTMLElement>('.ring-title')!,
    words = section.querySelector<HTMLElement>('.ring-words')!,
    canvas = section.querySelector('canvas')!,
    upright = matchMedia('(max-width: 1100px) and (max-aspect-ratio: 1/1)'), // as in ring.css
    answer = await fetch('/assets/company-marks.json', { signal });
  if (!answer.ok) return null;
  const drawings: Record<string, Mark> = await answer.json();
  if (signal.aborted) return null;
  let gl: T.WebGLRenderer;
  try {
    gl = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch {
    return null;
  }
  gl.toneMapping = T.ACESFilmicToneMapping;
  gl.toneMappingExposure = 1.12;
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = T.PCFShadowMap;

  const scene = new T.Scene(),
    eye = new T.PerspectiveCamera(32, 1, 5, 4000),
    sun = new T.DirectionalLight('#fff4ee', 2.3),
    table = new T.Mesh(new T.PlaneGeometry(6000, 6000).rotateX(-Math.PI / 2), new T.ShadowMaterial({ opacity: 0.2, color: '#5b1220' }));
  scene.environment = room(gl);
  scene.environmentIntensity = 0.68;
  eye.up.set(0, 0.3, -1); // it looks straight down at first
  sun.position.set(-170, 430, 130);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(upright.matches ? 1024 : 2048);
  sun.shadow.radius = 5;
  sun.shadow.normalBias = 1.3; // less, and the sleeves show stripes
  sun.shadow.bias = -0.002;
  Object.assign(sun.shadow.camera, { left: -340, right: 340, top: 340, bottom: -340, near: 1, far: 1400 });
  table.receiveShadow = true;
  scene.add(sun, sun.target, table);

  const shape = shapes(),
    list = companies.map((company, i) => {
      const parts = solids(drawings[company.id]),
        one = arm(shape, parts, company.color, company.ink),
        middle = new T.Group(); // the mark that floats in the ring while its company is read
      middle.add(sign(parts, company.color));
      scene.add(one.group, middle);
      return { ...one, middle, side: i % 2 ? -1 : 1, on: 0 }; // side: 1 comes from the left
    });

  // where an arm ends up in the ring: read from three boxes in each other
  const ring = new T.Group(),
    leg = new T.Group(),
    wrist = new T.Object3D();
  ring.add(leg);
  leg.add(wrist);
  const place = new T.Vector3(),
    way = new T.Quaternion(),
    unused = new T.Vector3(),
    start = new T.Vector3(),
    lean = new T.Quaternion(),
    angles = new T.Euler(),
    above = new T.Vector3(),
    beside = new T.Vector3(),
    look = new T.Vector3();

  let W = 1,
    H = 1,
    top = 0, // of the first arm, under the title
    bottom = 0,
    at = 0,
    turn = -picked(),
    last = 0,
    first = true;
  const mouse = { x: 0, y: 0, nowX: 0, nowY: 0 };

  function size(sharp: number) {
    W = canvas.clientWidth || 1;
    H = canvas.clientHeight || 1;
    gl.setPixelRatio(Math.min(devicePixelRatio, upright.matches ? sharp : 1.6));
    gl.setSize(W, H, false);
    eye.aspect = W / H;
    const seen = words.offsetHeight; // less than the canvas while a phone shows its address bar
    top = title.offsetTop + title.offsetHeight + (upright.matches ? 6 : 14);
    bottom = mix(seen, H, 0.5) - (upright.matches ? 20 : 34);
  }

  function draw(t: number) {
    const { travel, ring: aim } = scrolled(section, N),
      box = section.getBoundingClientRect();
    if (travel <= 0) return false; // it is just being taken off the page
    section.classList.toggle('is-open', aim > 0.5);
    passHeader(section, texts);
    const d = first ? 1e4 : Math.min(100, t - last),
      ease = (speed: number) => (first ? 1 : 1 - Math.exp(-d * speed)),
      limit = d * 0.00066; // however fast the page goes, the hands take their time
    at += clamp((aim - at) * ease(0.0027), -limit, limit);
    if (first) at = aim;
    const sel = picked(),
      tall = upright.matches,
      s = t / 1000,
      behind = ((((-sel - turn) % N) + N + N / 2) % N) - N / 2;
    turn += behind * ease(0.003) * smooth(0.6, 0.95, at);
    mouse.nowX += (mouse.x - mouse.nowX) * ease(0.0024);
    mouse.nowY += (mouse.y - mouse.nowY) * ease(0.0024);
    first = false;
    last = t;

    // the first scene is laid out in pixels: unit pixels for one step in the scene
    const rows = tall ? N : N / 2,
      pitch = (bottom - top) / rows,
      unit = Math.min(pitch / (tall ? 43 : 51), W / (tall ? 200 : 430)),
      step = Math.min(pitch / unit, tall ? 60 : 70),
      tips = tall ? W / 2 / unit - 7 : -7, // phones: past each other. wide screens: face to face
      hold = smooth(0.62, 0.92, at);

    list.forEach((one, i) => {
      const { group, side } = one,
        late = ((i * 3) % N) * 0.022,
        go = smooth(0.03 + late, 0.68 + late, at),
        flat = smooth(0.1, 0.6, go),
        row = tall ? i : i >> 1;
      one.on += ((i === sel ? smooth(0.93, 1, at) : 0) - one.on) * ease(0.0043);
      ring.rotation.y = ((i + turn) / N) * TURN - Math.PI + (1 - smooth(0, 0.85, at)) * 0.6;
      leg.position.z = -RADIUS - one.on * 7 - Math.sin(s * 1.1) * 1.2 * hold;
      leg.rotation.z = Math.atan2(RISE, SIDE);
      wrist.position.set(SIDE * 0.5 - 13, 3 + one.on * 3, 0);
      ring.updateMatrixWorld(true);
      wrist.matrixWorld.decompose(place, way, unused);
      start.set(side * (tips - REACH * BIG + Math.sin(s * 0.9 + i * 2) * 1.9), 14, ((top + bottom) / 2 - H / 2) / unit + (row - (rows - 1) / 2) * step);
      lean.setFromEuler(angles.set(Math.sin(s * 0.8 + i * 1.4) * 0.06, (side > 0 ? 0 : Math.PI) + Math.sin(s * 0.7 + i * 1.9) * 0.012, 0, 'YXZ'));
      group.position.lerpVectors(start, place, go);
      group.position.y += Math.sin(go * Math.PI) * (18 + ((i * 3) % N) * 9);
      group.quaternion.slerpQuaternions(lean, way, go);
      group.scale.setScalar(mix(BIG, 1, go));
      one.grip([0, 1, 2, 3].map((k) => mix(0.13 + 0.13 * Math.sin(s * 1.7 + i + k * 0.55), 0.92, smooth(k * 0.07, 0.78 + k * 0.07, hold))));
      // large and level with the eye at first, then across the sleeve: there is less of it to see in the ring
      one.print(mix(-52, -35, flat), mix(0.35, 0.172, flat), -side * (Math.PI / 2) * (1 - flat));
      one.middle.visible = one.on > 0.02;
      one.middle.scale.setScalar(Math.max(0.01, one.on * (tall ? 0.86 : 1)));
      one.middle.position.set(0, 8 + Math.sin(s * 1.2) * 2, 13); // a little towards the visitor: the middle of the opening, as it is seen
      one.middle.rotation.set(-Math.PI / 2 + (tall ? 0.62 : 0.72), 0, (1 - one.on) * 1.6);
      one.middle.children[0].rotation.y = Math.sin(s * 0.6) * 0.22;
    });
    table.position.y = mix(-34, -150, smooth(0.1, 0.8, at));

    eye.fov = tall ? 35 : 32;
    const high = H / unit / 2 / Math.tan((eye.fov * Math.PI) / 360) + 14,
      back = tall ? 1 : 1.07 * Math.max(1, 1.62 / eye.aspect), // further off where the picture is narrow
      k = smooth(0.05, 0.9, at);
    above.set(mouse.nowX * 14, high, high * 0.03 + mouse.nowY * 10);
    if (tall) beside.set(0, 835, 538);
    else beside.set(mouse.nowX * 90, 430 + mouse.nowY * 50, 440).multiplyScalar(back);
    eye.position.lerpVectors(above, beside, k);
    eye.lookAt(look.set(0, tall ? 0 : 4 * at, 0));
    eye.setViewOffset(W, H, tall ? 0 : -0.23 * at * W, tall ? 0.19 * at * H : -0.03 * at * H, W, H);
    gl.render(scene, eye);
    return Math.abs(aim - at) > 0.0008 || Math.abs(behind) * at > 0.004 || Math.abs((at > 0.99 ? 1 : 0) - list[sel].on) > 0.01;
  }

  /* ---------- A tap takes an arm, a swipe the next one ---------- */
  let down: { x: number; y: number } | null = null;
  const ray = new T.Raycaster();
  section.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    mouse.x = e.clientX / innerWidth - 0.5;
    mouse.y = e.clientY / innerHeight - 0.5;
  }, { signal });
  canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; }, { signal });
  canvas.addEventListener('pointercancel', () => { down = null; }, { signal });
  canvas.addEventListener('pointerup', (e) => {
    if (!down || !pick) return;
    const x = e.clientX - down.x,
      y = e.clientY - down.y,
      box = canvas.getBoundingClientRect();
    down = null;
    if (Math.abs(x) > 36 && Math.abs(x) > Math.abs(y) && at > 0.5) return pick((picked() + (x < 0 ? 1 : N - 1)) % N);
    if (Math.hypot(x, y) > 10) return;
    ray.setFromCamera(new T.Vector2(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2), eye);
    let hit: T.Object3D | null | undefined = ray.intersectObjects(list.map((one) => one.group), true)[0]?.object;
    while (hit && !list.some((one) => one.group === hit)) hit = hit.parent;
    if (hit) pick(list.findIndex((one) => one.group === hit));
  }, { signal });

  play({ section, canvas, gl, scenes: [scene], signal, lost, size, draw });
  return true;
}
