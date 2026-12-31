/* About as a city. It starts in a street at night, among the towers and the people. The eye goes up, and what connects the
   towers comes out: the streets are the logo. Vision sees it at first light; at the mission the customer's hand closes the last
   gap, and it is morning. Styles: app/city.css. Everything stops with the signal, when the page is left. */
import * as T from 'three';
import { clamp, customerFinger, mix, solid } from '../hero/hand';
import { FINGERS, LOOP, PALE } from '../hero/hand-data';
import { between, CX, CY, road } from '../journey/road';
import { crowd, FIGURE, NOISE, passHeader, play } from '../scene';
import { light } from '../iphone';

type Triple = [number, number, number];

const SCALE = 5, // the logo lies on the ground, five times its size
  ROAD = 4.4, // how high its surface is
  LAST = 4, // 0 and 1 in the street, 2 over the roofs, 3 vision, 4 mission
  LOT = 27;

const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Where the logo is on the ground: no tower stands on it, or too near. */
const outlines = [LOOP, PALE, ...FINGERS].map((d) => {
  const p: number[][] = [];
  for (let i = 0; i < d.length; i += 5) p.push([(d[i] - CX) * SCALE, (d[i + 1] - CY) * SCALE]);
  return p;
});
/** The distance from a place on the ground to the logo, 0 on it. */
function away(x: number, z: number) {
  let near = 1e9;
  for (const p of outlines) {
    let inside = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const [ax, az] = p[i],
        [bx, bz] = p[j],
        t = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2 || 1));
      near = Math.min(near, Math.hypot(ax + (bx - ax) * t - x, az + (bz - az) * t - z));
      if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inside = !inside;
    }
    if (inside) return 0;
  }
  return near;
}

/** Colours for shaders: night, first light, morning. k runs from 0 to 2. */
const three = (night: Triple, dawn: Triple, day: Triple) => (k: number) =>
  night.map((n, i) => (k < 1 ? mix(n, dawn[i], k) : mix(dawn[i], day[i], k - 1))) as Triple;
const LOW = three([0.2, 0.035, 0.065], [1, 0.52, 0.34], [1, 0.87, 0.79]),
  MID = three([0.085, 0.012, 0.032], [0.62, 0.16, 0.22], [0.96, 0.8, 0.76]),
  HIGH = three([0.02, 0.004, 0.014], [0.17, 0.035, 0.085], [0.84, 0.62, 0.6]);

const SKY = {
  vertexShader: `varying vec3 vDir;void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `varying vec3 vDir;uniform float light,time;uniform vec3 sun,low,mid,high;${NOISE}
  void main(){
    vec3 d=normalize(vDir);float h=max(d.y,0.),a=max(dot(d,sun),0.),on=smoothstep(.25,1.,light);
    vec3 c=mix(low,mid,smoothstep(0.,.2,h));c=mix(c,high,smoothstep(.14,.62,h));
    c+=on*(vec3(1.,.55,.3)*pow(a,14.)*.38+vec3(1.,.75,.5)*pow(a,120.)*.55);
    float f=cloud(d.xz/(h+.12)*vec2(.55,1.5)+vec2(time*.006,0.)),cl=smoothstep(.5,.86,f)*smoothstep(.015,.14,h)*(1.-smoothstep(.45,.9,h));
    c=mix(c,mix(vec3(.17,.04,.07),vec3(1.,.62,.48),on),cl*mix(.35,.6,on));
    vec2 g=vec2(atan(d.x,d.z)*90.,d.y*140.),id=floor(g);float s=hash(id);
    c+=smoothstep(.985,1.,s)*(1.-smoothstep(.05,.32,length(fract(g)-.5)))*smoothstep(.04,.3,h)*(1.-smoothstep(.1,.8,light))*(.55+.45*sin(time*2.+s*300.));
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  }`,
};

/* the people on the road, the same ones as on Why us */
const PEOPLE = `attribute vec4 seed;uniform sampler2D way;uniform float time,flat_,big;varying float vOn,vShine,vAlpha;varying vec2 vAt;
  void main(){
    float u=fract(seed.x+time*.0055*(.75+.5*seed.y))*254.,i=floor(u);vec3 p=texelFetch(way,ivec2(int(i),0),0).xyz,q=texelFetch(way,ivec2(int(i)+1,0),0).xyz;
    vec2 d=normalize(q.xz-p.xz);vec3 c=mix(p,q,u-i);c.xz+=vec2(-d.y,d.x)*(seed.z-.5)*46.;
    float size=big*(.85+.35*seed.w);c.y+=size*.5*(1.-flat_)+.1+abs(sin(time*5.+seed.x*80.))*.12;
    vec4 mv=viewMatrix*vec4(c,1.);mv.xy+=position.xy*size*2.;vAt=position.xy*2.;vOn=1.;vShine=.5;
    vAlpha=smoothstep(20.,42.,-mv.z)*smoothstep(0.,6.,u)*smoothstep(254.,248.,u);gl_Position=projectionMatrix*mv;
    vec4 nearer=projectionMatrix*vec4(mv.xy,min(mv.z+size*1.2,-1.),1.);gl_Position.z=nearer.z/nearer.w*gl_Position.w;}`;

/** section: the long box. Its .city-stage sticks, and holds the canvas and one .city-stop for each text.
    Null without WebGL. lost: the graphics gave up later on. */
export function createCity(section: HTMLElement, signal: AbortSignal, lost: () => void) {
  const stage = section.querySelector<HTMLElement>('.city-stage')!,
    words = section.querySelectorAll<HTMLElement>('.city-stops'),
    canvas = section.querySelector<HTMLCanvasElement>('canvas')!,
    texts = [...section.querySelectorAll<HTMLElement>('.city-stop')],
    upright = matchMedia('(max-width: 900px) and (max-aspect-ratio: 1/1)'); // as in city.css
  let gl: T.WebGLRenderer;
  try {
    gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch {
    return null;
  }
  gl.toneMapping = T.ACESFilmicToneMapping;
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = T.PCFShadowMap;
  gl.shadowMap.autoUpdate = false; // only the towers' height changes them

  const scene = new T.Scene(),
    eye = new T.PerspectiveCamera(38, 1, 2, 9000),
    fog = (scene.fog = new T.Fog('#7a2430', 100, 1000)),
    time = { value: 0 },
    sunAt = new T.Vector3(-0.47, 0.055, -0.88).normalize();

  // what glass and lacquer mirror: a warm evening with a few big windows
  {
    const c = document.createElement('canvas'),
      x = c.getContext('2d')!,
      g = x.createLinearGradient(0, 0, 0, 512);
    c.width = 1024;
    c.height = 512;
    ([[0, '#2a0a16'], [0.4, '#a8424a'], [0.5, '#ffb48a'], [0.54, '#3a0e18'], [1, '#120308']] as const).forEach(([at, color]) => g.addColorStop(at, color));
    x.fillStyle = g;
    x.fillRect(0, 0, 1024, 512);
    x.fillStyle = '#ffe0c4';
    x.fillRect(60, 190, 260, 40);
    x.fillStyle = '#ff9a78';
    x.fillRect(640, 150, 120, 60);
    const picture = new T.CanvasTexture(c),
      pmrem = new T.PMREMGenerator(gl);
    picture.mapping = T.EquirectangularReflectionMapping;
    picture.colorSpace = T.SRGBColorSpace;
    scene.environment = pmrem.fromEquirectangular(picture).texture;
    picture.dispose();
    pmrem.dispose();
  }

  const skyLook = { light: { value: 0 }, time, sun: { value: sunAt }, low: { value: [0, 0, 0] }, mid: { value: [0, 0, 0] }, high: { value: [0, 0, 0] } },
    sky = new T.Mesh(new T.SphereGeometry(5000, 48, 32), new T.ShaderMaterial({ ...SKY, defines: { OCTAVES: light() ? 3 : 5 }, uniforms: skyLook, side: T.BackSide, depthWrite: false, fog: false }));
  sky.renderOrder = -1;
  sky.frustumCulled = false;
  scene.add(sky);

  const sun = new T.DirectionalLight('#ffb48c', 2),
    fill = new T.DirectionalLight('#ffd8cc', 0.7);
  sun.position.set(-420, 620, -330);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(light() ? 1024 : 2048);
  sun.shadow.radius = 4;
  sun.shadow.normalBias = 1.5;
  sun.shadow.bias = -0.0006;
  Object.assign(sun.shadow.camera, { left: -640, right: 640, top: 460, bottom: -460, near: 50, far: 1700 });
  fill.position.set(300, 500, 500);
  scene.add(sun, fill);

  /* ---------- The towers: one to three boxes, one inside the other, all from the ground ---------- */
  let q = 11;
  const random = () => (q = (q * 16807) % 2147483647) / 2147483647,
    boxes: { x: number; z: number; w: number; d: number; h: number; id: number; gap: number; top: number }[] = [],
    roofs: T.Vector3[] = [];
  for (let x = -40 * LOT; x <= 40 * LOT; x += LOT)
    for (let z = -32 * LOT; z <= 32 * LOT; z += LOT) {
      const gap = away(x, z),
        w = LOT * (0.6 + random() * 0.2),
        d = LOT * (0.6 + random() * 0.2),
        id = random(),
        luck = random();
      if (gap < 17 || random() < 0.05) continue;
      const centre = Math.exp(-(((gap - 48) / 75) ** 2)) * (1 - smooth(420, 950, Math.hypot(x, z * 1.15)) * 0.8),
        h = 10 + random() * 18 + centre * (16 + luck ** 2.4 * 120),
        tiers = h > 74 ? 3 : h > 42 ? 2 : 1;
      for (let i = 0; i < tiers; i++) {
        const thin = 1 - i * 0.24;
        boxes.push({ x, z, w: w * thin, d: d * thin, h: h * [1, 0.72, 0.5][tiers - 1 - i], id, gap, top: i === tiers - 1 && tiers > 1 ? 1 : 0 });
      }
      if (h > 84) roofs.push(new T.Vector3(x, h, z));
    }
  const box = new T.BoxGeometry(1, 1, 1);
  box.translate(0, 0.5, 0);
  const windows = { lit: { value: 0 }, day: { value: 0 } },
    glass = new T.MeshStandardMaterial({ roughness: 0.42, metalness: 0.3 }),
    towers = new T.InstancedMesh(box, glass, boxes.length),
    own = new Float32Array(boxes.length * 4),
    m4 = new T.Matrix4(),
    straight = new T.Quaternion();
  boxes.forEach((b, i) => {
    towers.setMatrixAt(i, m4.compose(new T.Vector3(b.x, 0, b.z), straight, new T.Vector3(b.w, b.h, b.d)));
    own.set([b.id, b.gap, b.h, b.top], i * 4);
  });
  box.setAttribute('own', new T.InstancedBufferAttribute(own, 4));
  glass.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, windows);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 own;varying vec4 vOwn;varying vec3 vSpot,vFace;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOwn=own;vSpot=(instanceMatrix*vec4(position,1.)).xyz;vFace=normal;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec4 vOwn;varying vec3 vSpot,vFace;uniform float lit,day;float pick(vec3 p){return fract(sin(dot(p,vec3(12.98,78.23,37.71)))*43758.54);}')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float wall=1.-step(.5,abs(vFace.y));
        diffuseColor.rgb=mix(mix(vec3(.085,.014,.026),vec3(.17,.035,.055),vOwn.x),mix(vec3(.80,.62,.58),vec3(.96,.84,.80),vOwn.x),day);`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        if(wall>.5){
          vec2 g=vec2((abs(vFace.x)>.5?vSpot.z:vSpot.x)/2.7,vSpot.y/3.8),f=fract(g),id=floor(g);float far=max(fwidth(g.x),fwidth(g.y));
          float pane=smoothstep(.2,.26,f.x)*smoothstep(.8,.74,f.x)*smoothstep(.24,.3,f.y)*smoothstep(.82,.76,f.y);pane=mix(pane,.3,smoothstep(.3,.9,far));
          float share=lit*(.1+.34*vOwn.x),r=pick(vec3(id,vOwn.x*91.)),on=mix(step(1.-share,r),share,smoothstep(.35,1.1,far));
          totalEmissiveRadiance+=mix(vec3(1.,.46,.22),vec3(1.,.8,.58),fract(r*7.))*pane*on*(1.-day);
          diffuseColor.rgb*=1.-pane*mix(.3,.13,day);
          totalEmissiveRadiance+=vec3(1.,.5,.3)*vOwn.w*smoothstep(vOwn.z-2.6,vOwn.z-2.3,vSpot.y)*(1.-day)*lit*.4; // a line of light round the crown
          totalEmissiveRadiance+=vec3(1.,.34,.18)*exp(-vSpot.y/10.)*smoothstep(80.,14.,vOwn.y)*.55*(1.-day); // the light of the street
        }`,
      );
  };
  towers.castShadow = towers.receiveShadow = true;
  towers.frustumCulled = false;
  scene.add(towers);

  const earth = new T.MeshStandardMaterial({ roughness: 0.95 }),
    ground = new T.Mesh(new T.PlaneGeometry(9000, 9000), earth);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  /* ---------- The streets: the logo itself, laid flat ---------- */
  const edge = { value: 0 },
    lacquer = (color: string) => {
      const m = new T.MeshPhysicalMaterial({ color, metalness: 0.25, roughness: 0.36, clearcoat: 0.6 });
      m.onBeforeCompile = (s) => {
        s.uniforms.edge = edge;
        s.vertexShader = s.vertexShader
          .replace('#include <common>', '#include <common>\nattribute vec2 way;varying vec2 vWay;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWay=way;');
        s.fragmentShader = s.fragmentShader
          .replace('#include <common>', '#include <common>\nvarying vec2 vWay;uniform float edge;')
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.5,.26)*(1.-smoothstep(0.,.5,abs(vWay.y-1.)))*edge;');
      };
      return m;
    },
    wine = lacquer('#8a2136'),
    blush = lacquer('#e58f7c'),
    logo = new T.Group(),
    theirs = new T.Group(),
    lay = (shape: T.BufferGeometry, material: T.Material, to: T.Group) => {
      const m = new T.Mesh(shape, material);
      m.receiveShadow = true;
      m.frustumCulled = false;
      to.add(m);
      return m;
    };
  lay(solid(LOOP, 12, 0.5, 1.9), wine, logo);
  FINGERS.forEach((f) => (lay(solid(f, 6.5, 0.5, 1.9), wine, logo).position.z = 2.9));
  lay(solid(PALE, 12, 0.5, 1.9), blush, theirs);
  for (let i = 0; i < 4; i++) lay(customerFinger(i), blush, theirs).position.z = -5;
  logo.add(theirs);
  logo.rotation.x = -Math.PI / 2;
  logo.scale.set(SCALE, SCALE, 0.35);
  logo.position.y = ROAD - 2.1;
  scene.add(logo);

  /* ---------- People in the streets, and lines of light from roof to roof ---------- */
  const middle = road(),
    on = (u: number, y: number) => {
      const [x, up] = middle(u);
      return new T.Vector3(x * SCALE, y, -up * SCALE);
    },
    spots = new T.DataTexture(
      new Float32Array(Array.from({ length: 256 }, (_, i) => on(i / 255, ROAD)).flatMap((p) => [p.x, p.y, p.z, 1])),
      256,
      1,
      T.RGBAFormat,
      T.FloatType,
    );
  spots.needsUpdate = true;
  const flat = { value: 0 },
    big = { value: 3.6 },
    people = new T.Mesh(
      crowd(upright.matches ? 420 : 720),
      new T.ShaderMaterial({ vertexShader: PEOPLE, fragmentShader: FIGURE, uniforms: { way: { value: spots }, time, flat_: flat, big }, transparent: true, depthWrite: false }),
    );
  people.frustumCulled = false;
  scene.add(people);

  const places: number[] = [],
    ways: number[] = [];
  roofs.forEach((a, n) => {
    const others = roofs.filter((b) => b !== a && a.distanceTo(b) > 90).sort((b, c) => a.distanceTo(b) - a.distanceTo(c)),
      b = others[n % 3];
    if (!b) return;
    const rise = a.distanceTo(b) * 0.36,
      late = random(),
      at = (t: number) => a.clone().lerp(b, t).setY(mix(a.y, b.y, t) + Math.sin(t * Math.PI) * rise);
    for (let k = 0; k < 30; k++) {
      places.push(...at(k / 30).toArray(), ...at((k + 1) / 30).toArray());
      ways.push(k / 30, late, (k + 1) / 30, late);
    }
  });
  const lines = new T.BufferGeometry(),
    drawn = { value: 0 };
  lines.setAttribute('position', new T.Float32BufferAttribute(places, 3));
  lines.setAttribute('way', new T.Float32BufferAttribute(ways, 2));
  const arcs = new T.LineSegments(
    lines,
    new T.ShaderMaterial({
      uniforms: { drawn, time },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `attribute vec2 way;varying vec2 vWay;void main(){vWay=way;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 vWay;uniform float drawn,time;void main(){float g=smoothstep(vWay.y*.5,vWay.y*.5+.5,min(drawn,1.)),spark=fract(vWay.x-time*.22-vWay.y*9.);
        gl_FragColor=vec4(vec3(1.,.62,.4)*step(vWay.x,g)*(.35+1.5*smoothstep(.86,1.,spark))*(1.-max(0.,drawn-1.)),1.);}`,
    }),
  );
  arcs.frustumCulled = false;
  scene.add(arcs);

  /* ---------- The way of the eye ---------- */
  const FROM = [on(0.3, 13), on(0.42, 12), new T.Vector3(-90, 250, 500), new T.Vector3(0, 880, 890), new T.Vector3(0, 1270, 6)],
    TO = [on(0.41, 20), on(0.53, 22), new T.Vector3(10, 0, 10), new T.Vector3(0, 0, 14), new T.Vector3(0, 0, 0)],
    LIGHT = [0.5, 0.6, 0.78, 1, 2], // 0 night, 1 first light, 2 morning
    ASIDE = [0.09, 0.1, 0.2, 0.21, 0.205]; // how far the picture gives way to the words
  let last = 0,
    shown = -1,
    first = true,
    height = -1;
  const now = { at: 0 },
    from = new T.Vector3(),
    to = new T.Vector3();

  function size(sharp: number) {
    const W = canvas.clientWidth,
      H = canvas.clientHeight;
    if (!W || !H) return;
    gl.setPixelRatio(Math.min(devicePixelRatio, upright.matches ? sharp : 1.5));
    gl.setSize(W, H, false);
    eye.aspect = W / H;
    eye.fov = upright.matches ? 58 : 38;
  }

  function draw(t: number) {
    const travel = section.offsetHeight - stage.offsetHeight,
      box = section.getBoundingClientRect(),
      aim = clamp(-box.top / travel) * LAST,
      step = Math.round(aim);
    if (travel <= 0) return false; // it is just being taken off the page
    if (step !== shown) {
      shown = step;
      texts.forEach((el, i) => el.classList.toggle('on', i === step));
      section.classList.toggle('is-day', step === LAST);
      section.toggleAttribute('data-dark', step !== LAST); // the header takes its colours from this
    }
    passHeader(section, words);
    // the page glides already: this only takes the edge off
    now.at += (aim - now.at) * (first ? 1 : 1 - Math.exp(-Math.min(120, t - last) * 0.0095));
    first = false;
    last = t;
    time.value = t / 1000;

    const tall = upright.matches,
      at = now.at,
      i = Math.min(LAST - 1, Math.floor(at)),
      f = at - i,
      over = smooth(1, 2, at), // out of the street
      top = smooth(3, 4, at),
      light = between(LIGHT, at),
      day = clamp(light - 1),
      wide = tall ? mix(1, 1.62, smooth(1.4, 4, at)) : Math.max(1, mix(1, 1.62 / eye.aspect, over)); // further off where the picture is narrow
    // out of the street it goes up first, and only then away: never through a tower
    from.lerpVectors(FROM[i], FROM[i + 1], i === 1 ? f * f : f);
    if (i === 1) from.y = mix(FROM[1].y, FROM[2].y, 1 - (1 - f) ** 2);
    to.lerpVectors(TO[i], TO[i + 1], f);
    eye.position.copy(from).multiplyScalar(wide);
    if (at < 2) eye.position.set(from.x * mix(1, wide, over), from.y * mix(1, wide, over), from.z * mix(1, wide, over));
    eye.position.x += Math.sin(t * 0.0002) * 0.8;
    eye.position.y += Math.sin(t * 0.0009) * 0.25;
    eye.up.set(0, 1 - top * 0.999, -top).normalize();
    eye.lookAt(to);
    const W = canvas.clientWidth,
      H = canvas.clientHeight;
    eye.setViewOffset(W, H, tall ? 0 : -between(ASIDE, at) * W, tall ? mix(0.1, 0.17, over) * H : -0.02 * H, W, H);

    skyLook.light.value = light;
    skyLook.low.value = LOW(light);
    skyLook.mid.value = MID(light);
    skyLook.high.value = HIGH(light);
    sky.position.copy(eye.position);
    const haze = LOW(light);
    fog.color.setRGB(haze[0] * mix(0.72, 0.97, day), haze[1] * mix(0.6, 0.94, day), haze[2] * mix(0.66, 0.94, day));
    fog.near = mix(110, 800, over) * wide * wide;
    fog.far = mix(950, 3000, over) * wide * wide;
    earth.color.setRGB(mix(0.024, 0.84, day), mix(0.004, 0.68, day), mix(0.009, 0.64, day));
    sun.color.setRGB(1, mix(0.46, 0.86, day), mix(0.26, 0.76, day));
    sun.intensity = mix(1.5, 2.6, day);
    fill.intensity = mix(0.7, 0.5, day);
    scene.environmentIntensity = mix(0.75, 0.55, day);
    gl.toneMappingExposure = mix(1.12, 1.02, day);
    windows.lit.value = mix(0.75, 1, over);
    windows.day.value = day;
    edge.value = mix(mix(0.3, 1.5, smooth(1.4, 3, at)), 0, day);
    drawn.value = smooth(1.5, 2.9, at) + day;
    arcs.visible = drawn.value > 0.01 && drawn.value < 1.99;
    flat.value = smooth(1.5, 2.4, at);
    big.value = mix(3.6, tall ? 13 : 9, over);

    // the customer's hand comes in along its own line, and closes the gap
    const open = 1 - smooth(3.25, 3.95, at);
    theirs.position.set(open * 26, open * -34, 0);
    theirs.rotation.z = open * -0.5;
    theirs.visible = open < 0.995;

    // seen from high up the towers sink, and leave the view to the streets
    const h = mix(1, 0.3, smooth(2, 3, at));
    towers.scale.y = h;
    arcs.scale.y = h;
    if (Math.abs(h - height) > 0.004) {
      height = h;
      gl.shadowMap.needsUpdate = true;
    }
    gl.render(scene, eye);
    return Math.abs(aim - now.at) > 0.0008;
  }

  play({ section, canvas, gl, scenes: [scene], signal, lost, size, draw });
  return true;
}
