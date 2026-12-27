/* Home's services as the customer's road. The road is the logo itself: a light leaves the handshake, runs along the loop,
   rests at six stops, one for each service, and comes back to the grip. Styles: app/journey.css.
   Everything stops with the signal, when the page is left. */
import * as T from 'three';
import { FINGERS, LOOP, PALE } from '../hero/hand-data';
import { clamp, mix, room, solid } from '../hero/hand';

const CX = 73.75, // the solids are centred on the emblem
  CY = 35.8,
  RING = 35.45 - CX, // the middle of its left ring
  STOPS = [0.045, 0.24, 0.43, 0.6, 0.79, 1], // where on the loop each service is, 0 to 1
  YAW = [0.34, 0.2, -0.1, -0.36, -0.3, -0.12], // how the emblem is turned there
  LAST = STOPS.length - 1,
  DEPTH = 330; // the eye's distance

/** The value of a list between two of its entries. */
const between = (list: number[], at: number) => {
  const i = Math.min(list.length - 2, Math.floor(at));
  return mix(list[i], list[i + 1], at - i);
};

/* The customer's fingers. In the logo they are out of sight behind our palm; from the side they show.
   Same slant, round ends and gaps as ours, side by side along the pale palm's edge. */
const knuckle = (i: number) => {
  const y = 54.1 + (i + 0.5) * 4.25;
  return [27.6 + (y - 53.5) * 0.617, y];
};
function customerFinger(i: number) {
  const [x, y] = knuckle(i),
    long = [15.5, 18, 17.5, 15][i],
    at = (d: number, v: number) => [x + d + v * 0.617, y + d * 0.085 + v],
    corners = [at(3.4, -1.85), at(3.4, 1.85), at(-long, 1.85), at(-long, -1.85)],
    out: number[] = [];
  corners.forEach((p, k) => {
    const towards = (q: number[], r: number) => {
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      return [p[0] + ((q[0] - p[0]) / l) * r, p[1] + ((q[1] - p[1]) / l) * r];
    };
    const r = k > 1 ? 1.45 : 0.3, // round at the tip, square at the palm
      a = towards(corners[(k + 3) % 4], r),
      b = towards(corners[(k + 1) % 4], r);
    for (let j = 0; j <= 6; j++) {
      const t = j / 6,
        u = 1 - t,
        [px, py] = [0, 1].map((n) => u * u * a[n] + 2 * u * t * p[n] + t * t * b[n]);
      out.push(px, py, px, py, 0);
    }
  });
  return solid(out, 5.4, 0.5, 1.3);
}

/** The middle of the loop's band, from the hand all the way round. */
function road() {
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

/** section: the long box. Its .journey-stage sticks, and holds the canvas and one .journey-stop for each service.
    Null without WebGL. lost: the graphics gave up later on. */
export function createJourney(section: HTMLElement, signal: AbortSignal, lost: () => void) {
  const stage = section.querySelector<HTMLElement>('.journey-stage')!,
    canvas = section.querySelector<HTMLCanvasElement>('canvas')!,
    texts = [...section.querySelectorAll<HTMLElement>('.journey-stop')],
    stacked = matchMedia('(max-width: 900px) and (max-aspect-ratio: 1/1)'); // as in journey.css
  let gl: T.WebGLRenderer;
  try {
    gl = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch {
    return null;
  }
  gl.toneMapping = T.ACESFilmicToneMapping;
  gl.toneMappingExposure = 1.4;
  gl.setClearColor(0, 0);
  gl.shadowMap.enabled = true;

  const scene = new T.Scene(),
    eye = new T.PerspectiveCamera(26, 1, 20, 900),
    span = 2 * DEPTH * Math.tan((13 * Math.PI) / 180), // the height the eye sees at the emblem
    key = new T.DirectionalLight('#ffe3da', 2.2),
    rim = new T.DirectionalLight('#ff5a4a', 1.6);
  eye.position.z = DEPTH;
  scene.environment = room(gl);
  key.position.set(-80, 140, 170);
  rim.position.set(1, -0.25, 0.25);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 5;
  key.shadow.normalBias = 0.5;
  key.shadow.bias = -0.0008;
  Object.assign(key.shadow.camera, { left: -130, right: 130, top: 100, bottom: -100, near: 1, far: 460 });
  scene.add(key, rim);

  // lacquer: the light's trail glows along the edge of the band, as far as the ball has come
  const run = { value: 0 };
  const wine = new T.MeshPhysicalMaterial({ color: '#6c1528', metalness: 0.3, roughness: 0.24, clearcoat: 0.6, clearcoatRoughness: 0.15 }),
    blush = new T.MeshPhysicalMaterial({ color: '#e9c4bf', metalness: 0.25, roughness: 0.24, clearcoat: 0.6, clearcoatRoughness: 0.15 });
  wine.onBeforeCompile = (s) => {
    s.uniforms.run = run;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 way; varying vec2 vWay;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWay = way;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vWay; uniform float run;')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float lit = smoothstep(run, run - .05, vWay.x) * smoothstep(.0, .05, vWay.x), head = exp(-pow((vWay.x - run) / .04, 2.0)) * smoothstep(.0, .04, run);
        totalEmissiveRadiance += vec3(1.0, .42, .16) * ((1.0 - smoothstep(.0, .5, abs(vWay.y - 1.0))) * (lit * .55 + head * 3.0) + head * .35);`,
      );
  };

  const world = new T.Group(),
    all = new T.Group();
  world.add(all);
  scene.add(world);
  const mesh = (shape: T.BufferGeometry, material: T.Material) => {
    const m = new T.Mesh(shape, material);
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    all.add(m);
    return m;
  };
  mesh(solid(LOOP, 12, 0.5, 1.9), wine);
  mesh(solid(PALE, 12, 0.5, 1.9), blush);
  FINGERS.forEach((f) => mesh(solid(f, 6.5, 0.5, 1.9), wine));
  // under our palm they are always in its shade: a darker tone, and no shadows to speckle them
  const shade = blush.clone();
  shade.color.set('#a8736f');
  for (let i = 0; i < 4; i++) {
    const finger = mesh(customerFinger(i), shade);
    finger.position.z = -12.6;
    finger.castShadow = finger.receiveShadow = false;
  }

  const on = road(),
    ball = mesh(new T.SphereGeometry(3.6, 40, 28), new T.MeshStandardMaterial({ color: '#fff', emissive: '#ff9a5c', emissiveIntensity: 1.1, roughness: 0.25 })),
    glow = new T.PointLight('#ff9250', 60, 60, 1),
    torus = new T.TorusGeometry(4.4, 0.55, 14, 48);
  all.add(glow);
  const rings = STOPS.map((u) => {
    const material = new T.MeshStandardMaterial({ color: '#e9c4bf', emissive: '#ff9a5c', emissiveIntensity: 0, roughness: 0.3 }),
      ring = new T.Mesh(torus, material),
      [x, y] = on(u);
    ring.position.set(x, y, 0.5);
    all.add(ring);
    return material;
  });

  let W = 0,
    H = 0,
    raf = 0,
    resting = 0,
    last = 0,
    shown = -1,
    near = false,
    first = true;
  const now = { u: 0, x: 0, y: 0, end: 0, yaw: 0 },
    middle = new T.Vector3();

  function size() {
    if (!canvas.clientWidth || !canvas.clientHeight) return;
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    gl.setPixelRatio(Math.min(devicePixelRatio, stacked.matches ? 2 : 1.6));
    gl.setSize(W, H, false);
    eye.aspect = W / H;
    eye.updateProjectionMatrix();
  }

  const wake = () => {
    if (!raf && near && !document.hidden && !signal.aborted) raf = requestAnimationFrame(frame);
  };
  function frame(time: number) {
    raf = 0;
    draw(time);
    // travelling: every frame. At rest the emblem only breathes and the ball hops: 30 pictures a second are plenty
    clearTimeout(resting);
    if (moving) wake();
    else resting = window.setTimeout(wake, 22);
  }
  let moving = false;
  function draw(time: number) {
    const travel = section.offsetHeight - stage.offsetHeight,
      at = clamp(-section.getBoundingClientRect().top / travel) * LAST, // 0 the first service, 5 the last
      step = Math.round(at);
    if (step !== shown) {
      shown = step;
      texts.forEach((el, i) => el.classList.toggle('on', i === step));
    }
    const k = first ? 1 : 1 - Math.exp(-Math.min(3, (time - last) / 16.7) * 0.13);
    first = false;
    last = time;
    const t = time / 1000,
      u = between(STOPS, at),
      end = clamp(at - LAST + 1), // the way back to the grip: the whole emblem comes into view
      small = stacked.matches;
    now.u += (u - now.u) * k;
    moving = Math.abs(u - now.u) > 0.0005;
    const [x, y] = on(now.u);
    now.x += (x * 0.72 * (1 - end) - now.x) * k;
    now.y += (y * 0.6 * (1 - end) - now.y) * k;
    now.end += (end - now.end) * k;
    now.yaw += (between(YAW, at) - now.yaw) * k;

    world.scale.setScalar(((small ? Math.min(0.9 * W, 0.58 * H) : 0.54 * W) * span) / H / mix(100, 156, now.end));
    world.position.set((((small ? 0.5 : 0.305) - 0.5) * span * W) / H, (0.5 - (small ? 0.25 : 0.52)) * span, 0);
    all.rotation.set(mix(-0.86, -0.32, now.end), 0, now.yaw + Math.sin(t * 0.35) * 0.03);
    all.position.copy(middle.set(now.x, now.y, -4).applyEuler(all.rotation)).negate();

    const settled = Math.abs(STOPS[step] - now.u) < 0.01,
      hop = settled ? Math.abs(Math.sin(t * 2.2)) * 1.6 : 0;
    ball.position.set(x, y, 3.8 + hop);
    glow.position.set(x, y, 14);
    run.value = now.u;
    rings.forEach((m, i) => {
      m.emissiveIntensity += ((now.u >= STOPS[i] - 0.012 ? 0.9 : 0) - m.emissiveIntensity) * 0.12;
    });
    gl.render(scene, eye);
  }

  addEventListener('scroll', wake, { passive: true, signal });
  document.addEventListener('visibilitychange', wake, { signal });
  const seen = new IntersectionObserver((all) => {
      near = all.at(-1)!.isIntersecting; // after a jump there can be two: only the last one still holds
      wake();
    }),
    sized = new ResizeObserver(() => {
      size();
      wake();
    });
  canvas.addEventListener('webglcontextlost', lost, { signal });
  signal.addEventListener('abort', () => {
    cancelAnimationFrame(raf);
    clearTimeout(resting);
    seen.disconnect();
    sized.disconnect();
    scene.traverse((o) => {
      if (!(o instanceof T.Mesh)) return;
      o.geometry.dispose();
      (o.material as T.Material).dispose();
    });
    scene.environment?.dispose();
    key.dispose();
    gl.dispose();
  });
  size();
  draw(performance.now()); // the slow first picture, before anyone looks
  seen.observe(section);
  sized.observe(canvas);
  return true;
}
