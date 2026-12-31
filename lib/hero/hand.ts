/* The logo in lacquer: a loop that ends in a hand, four fingers on their knuckles, and the pale end they take.
   Its points know two places, the logo's and the building's (hand-data.js), and the camera is the photo's own. */
import * as T from 'three';
import {CAMERA, PHOTO, LOOP, PALE, FINGERS} from './hand-data';
import {light} from '../iphone';
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const [FOCAL, RX, RY, RZ, TX, TY, TZ] = CAMERA,
  CX = 73.75,
  CY = 35.8,
  KNEE = [17.5, 57.3],
  HUB = [35.45, 35.8];

type Pair = [number, number];
type Place = {x: number; y: number; h: number};
/** come: the pale end arrives, 0 to 1. shut: four fingers, 0 open to 1. near: how close the eye is to the grip.
    run: the light, along the loop. land: 1 is the building. */
export type Pose = {
  come: number;
  shut: number[];
  near: number;
  run: number;
  glow: number;
  land: number;
  time: number;
  lean: Pair;
};

/* A flat shape made solid: a face, a bevel that catches the light, a side, and the same behind. */
export function solid(data: number[], thick: number, bevel: number, round: number) {
  const n = data.length / 5,
    P: Pair[] = [],
    S: Pair[] = [],
    R: number[] = [];
  for (let i = 0; i < n; i++) {
    const k = i * 5;
    P.push([data[k] - CX, CY - data[k + 1]]);
    S.push([data[k + 2] - CX, CY - data[k + 3]]);
    R.push(data[k + 4]);
  }
  const area = P.reduce((s, p, i) => {
    const q = P[(i + 1) % n];
    return s + p[0] * q[1] - q[0] * p[1];
  }, 0);
  if (area < 0) {
    P.reverse();
    S.reverse();
    R.reverse();
  }
  const E = P.map((p, i) => {
    const q = P[(i + 1) % n],
      l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    return [(q[1] - p[1]) / l, (p[0] - q[0]) / l] as Pair;
  }); // outward, edge by edge
  const soft = P.map((_, i) => {
    const a = E[(i + n - 1) % n],
      b = E[i];
    return a[0] * b[0] + a[1] * b[1] > 0.8;
  });
  const out = P.map((_, i) => {
    const a = E[(i + n - 1) % n],
      b = E[i],
      x = a[0] + b[0],
      y = a[1] + b[1],
      d = Math.max(0.45, 1 + a[0] * b[0] + a[1] * b[1]);
    return [x / d, y / d] as Pair;
  });
  const cut = R.map((r) => r < 0),
    sharp = soft.map((s, i) => (s || cut[i] ? -1 : i)).filter((i) => i >= 0);
  /* a point drawn inwards: beside a corner it would cross the other side, so there it joins the corner's own */
  const close = (x: number, y: number) => {
    let m = 1e9;
    for (let i = 0; i < n; i++) {
      const p = P[i],
        q = P[(i + 1) % n],
        dx = q[0] - p[0],
        dy = q[1] - p[1],
        t = clamp(((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy || 1));
      m = Math.min(m, (p[0] + dx * t - x) ** 2 + (p[1] + dy * t - y) ** 2);
    }
    return Math.sqrt(m);
  };
  const drawn: Record<number, Pair[]> = {},
    inward = (d: number) =>
      (drawn[d] ||= P.map((p, i): Pair => {
        if (cut[i] || !d) return [0, 0];
        const v: Pair = [-out[i][0] * d, -out[i][1] * d];
        if (close(p[0] + v[0], p[1] + v[1]) > d * 0.93) return v;
        let c = -1,
          m = (d * 3.2) ** 2;
        for (const k of sharp) {
          const e = (P[k][0] - p[0]) ** 2 + (P[k][1] - p[1]) ** 2;
          if (e < m) {
            m = e;
            c = k;
          }
        }
        return c < 0 ? [v[0] * 0.6, v[1] * 0.6] : [P[c][0] - out[c][0] * d - p[0], P[c][1] - out[c][1] * d - p[1]];
      }));
  const pos: number[] = [],
    spot: number[] = [],
    nor: number[] = [],
    way: number[] = [],
    idx: number[] = [];
  // kind: 0 a face, 1 the front bevel, 2 a side
  const put = (i: number, inset: number, z: number, nx: number, ny: number, nz: number, kind: number) => {
    const [ox, oy] = inward(inset)[i];
    if (cut[i] && kind < 2) {
      z = 0;
      nx = ny = 0;
      nz = 1;
    }
    pos.push(P[i][0] + ox, P[i][1] + oy, z);
    spot.push(S[i][0] + ox, S[i][1] + oy);
    const l = Math.hypot(nx, ny, nz);
    nor.push(nx / l, ny / l, nz / l);
    way.push(Math.max(0, R[i]), kind);
    return pos.length / 3 - 1;
  };
  const face = tri(P.map((p, i) => new T.Vector2(p[0] + inward(round)[i][0], p[1] + inward(round)[i][1])));
  for (const [z, s] of [
    [0, 1],
    [-thick, -1],
  ]) {
    const o = pos.length / 3;
    for (let i = 0; i < n; i++) put(i, s > 0 ? round : bevel, z, 0, 0, s, 0);
    face.forEach(([a, b, c]) => idx.push(o + a, o + (s > 0 ? b : c), o + (s > 0 ? c : b)));
  }
  // the face rolls over softly before the bevel: [inset, z, inset, z, lean of the normal at both ends, kind]
  const bands = [
    [round, 0, bevel, -0.32, 0, 0.38, 0],
    [bevel, -0.32, 0, -bevel - 0.32, 0.5, 1.6, 1],
    [0, -bevel - 0.32, 0, bevel - thick, 9, 9, 2],
    [0, bevel - thick, bevel, -thick, 9, -1, 2],
  ];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n,
      side = (k: number) => (soft[k] ? out[k] : E[i]);
    for (const [i0, z0, i1, z1, l0, l1, kind] of bands) {
      const a = side(i),
        b = side(j),
        on = (k: number, d: Pair, i: number, z: number, l: number) =>
          l < 0
            ? put(k, i, z, d[0], d[1], -1, kind)
            : l > 8
              ? put(k, i, z, d[0], d[1], 0, kind)
              : put(k, i, z, d[0] * l, d[1] * l, 1, kind),
        v = [on(i, a, i0, z0, l0), on(i, a, i1, z1, l1), on(j, b, i1, z1, l1), on(j, b, i0, z0, l0)];
      idx.push(v[0], v[1], v[2], v[0], v[2], v[3]);
    }
  }
  const g = new T.BufferGeometry(),
    set = (k: string, a: number[], m: number) => g.setAttribute(k, new T.BufferAttribute(new Float32Array(a), m));
  set('position', pos, 3);
  set('normal', nor, 3);
  set('spot', spot, 2);
  set('way', way, 2);
  g.setIndex(idx);
  return g;
}

const tri = (p: T.Vector2[]) => T.ShapeUtils.triangulateShape(p, []);

/* The other hand's four fingers. In the logo they are out of sight behind our palm; on their own, or from the side, they show.
   Same slant, round ends and gaps as ours, side by side along the pale palm's edge. */
const knuckle = (i: number) => {
  const y = 54.1 + (i + 0.5) * 4.25;
  return [27.6 + (y - 53.5) * 0.617, y];
};
export function customerFinger(i: number) {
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

/* What the lacquer sees: a dark red room with long lamps. */
export function room(gl: T.WebGLRenderer) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const x = c.getContext('2d')!,
    g = x.createLinearGradient(0, 0, 0, 512);
  [
    [0, '#5a1620'],
    [0.3, '#2a070d'],
    [0.5, '#4a0f19'],
    [0.56, '#160306'],
    [1, '#080102'],
  ].forEach(([at, tone]) => g.addColorStop(at as number, tone as string));
  x.fillStyle = g;
  x.fillRect(0, 0, 1024, 512);
  x.filter = 'blur(5px)';
  [
    [60, 70, 250, 26, '#fff'],
    [380, 30, 40, 190, '#ffe9e4'],
    [560, 96, 330, 20, '#ffd9d2'],
    [930, 20, 34, 210, '#fff'],
    [250, 200, 40, 60, '#ff6a5a'],
    [700, 210, 190, 14, '#ffb08a'],
    [0, 236, 300, 10, '#ff9a72'],
  ].forEach(([a, b, w, h, k]) => {
    x.fillStyle = k as string;
    x.fillRect(a as number, b as number, w as number, h as number);
  });
  const t = new T.CanvasTexture(c);
  t.mapping = T.EquirectangularReflectionMapping;
  t.colorSpace = T.SRGBColorSpace;
  const m = new T.PMREMGenerator(gl),
    o = m.fromEquirectangular(t).texture;
  t.dispose();
  m.dispose();
  return o;
}

export function createHand(canvas: HTMLCanvasElement) {
  let gl: T.WebGLRenderer;
  try {
    gl = new T.WebGLRenderer({canvas, antialias: true, alpha: true, powerPreference: 'high-performance'});
  } catch {
    return null;
  }
  gl.toneMapping = T.ACESFilmicToneMapping;
  gl.toneMappingExposure = 1.4;
  gl.setClearColor(0, 0);
  gl.autoClear = false;
  const scene = new T.Scene(),
    eye = new T.PerspectiveCamera((2 * Math.atan(PHOTO[1] / 2 / FOCAL) * 180) / Math.PI, PHOTO[0] / PHOTO[1], 5, 2000);
  scene.environment = room(gl);
  const key = new T.DirectionalLight('#ffe3da', 2.2),
    rim = new T.DirectionalLight('#ff5a4a', 1.6);
  key.position.set(-0.5, 1, 0.9);
  rim.position.set(1, -0.25, 0.25);
  scene.add(key, rim);
  const same = {morph: {value: 0}, run: {value: -0.2}, glow: {value: 0}, floor: {value: 0}, mirror: {value: 0}},
    // the other arm comes from behind the band: what would look out on the band's far side is not drawn
    veil = {veil: {value: 0}, into: {value: new T.Matrix4()}, eyeAt: {value: new T.Vector3()}};
  const lacquer = (color: string, metal: number, rough: number, pale: boolean) => {
    const m = new T.MeshStandardMaterial({color, metalness: metal, roughness: rough});
    m.customProgramCacheKey = () => (pale ? 'pale' : 'wine'); // the same function for both, but not the same shader
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, same, {floor_y: same.floor}, pale && veil);
      s.vertexShader = s.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nattribute vec2 spot; attribute vec2 way; varying vec2 vWay; varying float vHigh; uniform float morph;',
        )
        .replace(
          '#include <begin_vertex>',
          'vec3 transformed = vec3(mix(position.xy, spot, morph), position.z * mix(1.0, 1.7, morph)); vWay = way;',
        )
        .replace('#include <project_vertex>', '#include <project_vertex>\nvHigh = (modelMatrix * vec4(transformed, 1.0)).y;');
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying vec2 vWay; varying float vHigh; uniform float run, glow, mirror, floor_y;',
        )
        .replace('#include <opaque_fragment>', '#include <opaque_fragment>\nif (vHigh < floor_y && mirror < .5) discard;')
        .replace(
          '#include <dithering_fragment>',
          '#include <dithering_fragment>\nif (mirror > .5) gl_FragColor *= .34 * exp((vHigh - floor_y) / 15.0) * step(vHigh, floor_y);',
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
        float along = vWay.x, lit = smoothstep(run, run - .05, along) * smoothstep(.0, .05, along), head = exp(-pow((along - run) / .035, 2.0)) * smoothstep(.0, .04, run) * step(run, 1.1);
        float line = (1.0 - smoothstep(.0, .5, abs(vWay.y - 1.0))) * ${pale ? '0.0' : '1.0'};
        totalEmissiveRadiance += vec3(1.0, .42, .16) * line * (lit * glow * .95 + head * 3.0);`,
        );
      if (!pale) return;
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vIn; uniform mat4 into;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvIn = (into * modelMatrix * vec4(transformed, 1.0)).xyz;');
      // where the eye's line meets the band's plane, in the logo's own units: past the middle of the ring's top, or of the long slope
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vIn; uniform vec3 eyeAt; uniform float veil;')
        .replace(
          '#include <clipping_planes_fragment>',
          `#include <clipping_planes_fragment>
        if (veil > .5) {
          vec2 on = mix(eyeAt, vIn, (-6.0 - eyeAt.z) / (vIn.z - eyeAt.z)).xy;
          vec2 at = vec2(on.x + ${CX.toFixed(2)}, ${CY.toFixed(2)} - on.y);
          if ((at.x - 59.9) * .766 - (at.y - 19.7) * .644 > 0.0 || (at.y < 19.7 && distance(at, vec2(35.45, 35.8)) > 29.2)) discard;
        }`,
        );
    };
    return m;
  };
  const wine = lacquer('#6c1528', 0.34, 0.2, false),
    blush = lacquer('#e9c4bf', 0.3, 0.26, true),
    world = new T.Group(),
    all = new T.Group(),
    arm = new T.Group();
  world.add(all);
  scene.add(world);
  const mesh = (d: number[], m: T.Material, thick = 12) => {
    const o = new T.Mesh(solid(d, thick, 0.5, 1.9), m);
    o.frustumCulled = false;
    o.castShadow = o.receiveShadow = true;
    return o;
  };
  all.add(mesh(LOOP, wine), arm);
  const pale = mesh(PALE, blush);
  pale.position.set(CX - HUB[0], HUB[1] - CY, 0);
  arm.position.set(HUB[0] - CX, CY - HUB[1], 0);
  arm.add(pale);
  const slant = new T.Vector3(0.525, -0.851, 0), // along the pale palm's edge
    theirs = [0, 1, 2, 3].map((i) => {
      const [x, y] = knuckle(i),
        g = new T.Group(),
        m = new T.Mesh(customerFinger(i), blush);
      m.frustumCulled = false;
      m.castShadow = true;
      g.position.set(x - HUB[0], HUB[1] - y, -13.6);
      m.position.set(CX - x, y - CY, 1);
      g.add(m);
      arm.add(g);
      return g;
    });
  const tone = (inRoom: string, atDawn: string) => [new T.Color(inRoom), new T.Color(atDawn)] as const,
    tones = [tone('#6c1528', '#43161d'), tone('#e9c4bf', '#a37f79')]; // in the red room, and in the photo's dawn
  const line = new T.Vector3(1, -0.095, 0).normalize(),
    knee = new T.Vector3(KNEE[0] - CX, CY - KNEE[1], -3.2);
  const fingers = FINGERS.map((d) => {
    const g = new T.Group(),
      m = mesh(d, wine, 6.5);
    g.position.copy(knee);
    m.position.copy(knee).negate();
    g.add(m);
    all.add(g);
    return g;
  });
  gl.shadowMap.enabled = true;
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 5;
  key.shadow.normalBias = 0.5;
  key.shadow.bias = -0.0008;
  Object.assign(key.shadow.camera, {left: -95, right: 95, top: 75, bottom: -75, near: 1, far: 420});
  scene.add(key.target);
  const spark = new T.PointLight('#ff8a4a', 0, 110, 1);
  all.add(spark);
  const middle: Pair[] = [];
  {
    const e: number[][] = [];
    for (let i = 0; i < LOOP.length; i += 5) e.push([LOOP[i + 4], LOOP[i] - CX, CY - LOOP[i + 1]]);
    for (let k = 0; k <= 40; k++) {
      const near = e.filter((q) => Math.abs(q[0] - k / 40) < 0.02);
      middle.push([near.reduce((s, q) => s + q[1], 0) / near.length, near.reduce((s, q) => s + q[2], 0) / near.length]);
    }
  }

  const turn = new T.Vector3(RX, RY, RZ),
    there = new T.Quaternion().setFromAxisAngle(turn.clone().normalize(), turn.length()),
    here = new T.Quaternion(),
    q = new T.Quaternion(),
    up = new T.Vector3(0, 1, 0),
    side = new T.Vector3(1, 0, 0),
    to = new T.Vector3(TX, TY, -TZ),
    from = new T.Vector3(),
    a = new T.Vector3();
  let view: Record<'rest' | 'close', {x: number; y: number; z: number}> | null = null;
  /* photo: where the picture lies on the canvas. rest: the whole loop's place; close: the grip's; x y as parts of the canvas, h its height in it. */
  function size(w: number, h: number, photo: {x: number; y: number; w: number; h: number}, rest: Place, close: Place) {
    gl.setPixelRatio(Math.min(devicePixelRatio, w < 768 ? (light() ? 2 : 2.5) : 1.6));
    gl.setSize(w, h, false);
    eye.setViewOffset(photo.w, photo.h, -photo.x, -photo.y, w, h);
    const f = (FOCAL * photo.w) / PHOTO[0],
      place = (s: Place) => {
        const z = (f * 71.6) / (s.h * h);
        return {z, x: (s.x * w - photo.x - photo.w / 2) / f, y: -(s.y * h - photo.y - photo.h / 2) / f};
      };
    view = {rest: place(rest), close: place(close)};
  }
  function draw({come, shut, near, run, glow, land, time, lean}: Pose) {
    if (!view) return;
    const calm = 1 - land,
      zi = 1 / mix(1 / view.rest.z, 1 / view.close.z, near),
      sx = mix(view.rest.x, view.close.x, near),
      sy = mix(view.rest.y, view.close.y, near);
    here
      .setFromAxisAngle(up, mix(-0.34, 0.42, near) + Math.sin(time * 0.5) * 0.05 * calm + lean[0] * 0.16 * calm)
      .multiply(q.setFromAxisAngle(side, mix(0.1, -0.24, near) + Math.sin(time * 0.37) * 0.025 * calm + lean[1] * 0.1 * calm));
    a.set(mix(0, 24 - CX, near), mix(0, CY - 55, near), -6).applyQuaternion(here);
    from.set(sx * zi, sy * zi, -zi).sub(a);
    all.position.lerpVectors(from, to, land);
    all.quaternion.copy(here).slerp(there, land);
    same.morph.value = land;
    const away = 1 - come;
    arm.rotation.z = away * 1.55;
    arm.position.z = -15 * smooth(0, 0.35, away);
    arm.rotation.x = 0;
    fingers.forEach((g, i) => {
      const o = 1 - shut[i];
      g.quaternion.setFromAxisAngle(line, -o * (1.12 + (3 - i) * 0.16));
    });
    // the other hand's fingers: open on the way, closed behind our palm. The building has none: they draw in as it rises
    const hold = smooth(0.55, 1, come),
      out = 1 - smooth(0, 0.2, land);
    theirs.forEach((g, i) => {
      g.quaternion.setFromAxisAngle(slant, (hold - 1) * (0.24 + i * 0.05));
      g.scale.setScalar(Math.max(out, 0.001));
      g.visible = out > 0;
    });
    same.run.value = run;
    same.glow.value = glow;
    const k = clamp(run) * 40,
      i = Math.min(39, Math.floor(k)),
      m = middle[i],
      n = middle[i + 1];
    spark.position.set(mix(m[0], n[0], k - i), mix(m[1], n[1], k - i), 26);
    spark.intensity = run > 0.001 ? 95 * smooth(0, 0.06, run) * (1 - smooth(1, 1.2, run)) : 0;
    key.target.position.copy(all.position);
    key.position.set(-95, 150, 150).add(all.position);
    key.shadow.intensity = 1 - land;
    wine.color.lerpColors(...tones[0], land);
    blush.color.lerpColors(...tones[1], land);
    rim.intensity = mix(1.6, 0.2, land);
    wine.roughness = mix(0.2, 0.42, land);
    blush.roughness = mix(0.26, 0.5, land);
    // it stands on a polished floor: the same thing once more, upside down and dying away, drawn first
    const floor = land > 0.001 ? -1e4 : all.position.y - 37.5,
      shade = near < 0.999 && land < 0.001;
    same.floor.value = floor;
    veil.veil.value = land < 0.001 ? 1 : 0;
    const show = () => {
      world.updateMatrixWorld(true);
      veil.into.value.copy(all.matrixWorld).invert();
      veil.eyeAt.value.copy(eye.position).applyMatrix4(veil.into.value);
      gl.render(scene, eye);
    };
    gl.clear();
    if (shade) {
      world.scale.y = -1;
      world.position.y = 2 * floor;
      same.mirror.value = 1;
      show();
      gl.clearDepth();
      world.scale.y = 1;
      world.position.y = 0;
      same.mirror.value = 0;
    }
    show();
  }
  function stop() {
    scene.traverse((o) => {
      if (o instanceof T.Mesh) o.geometry.dispose();
    });
    wine.dispose();
    blush.dispose();
    scene.environment?.dispose();
    key.dispose();
    gl.dispose();
    gl.forceContextLoss();
  }
  return {size, draw, stop};
}
