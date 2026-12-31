/* Why us as a ride. The logo lies down as a road, the visitor travels along it with the people it brings, and every arch
   is one reason: what happens to the people as they pass under it is what the words say. At the end the eye goes up,
   and the road turns out to be the handshake. Styles: app/why.css. Everything stops with the signal, when the page is left. */
import * as T from 'three';
import { light } from '../iphone';
import { clamp } from '../hero/hand';
import { crowd, FIGURE, NOISE, passHeader, play } from '../scene';
import { along, bell, createPath, GATES, heading, LAST, POINTS, reached, RISE, risen, smooth, TOP, UP } from './path';

type Part = { v: string; n: string; i: string };
/** public/assets/why-road.json: the solids of the logo laid down as a road. main is ours, hand is the customer's */
export type Road = { main: Part[]; hand: Part[] };

const FLOOR = -5;

/** Morning all round: a low sun, thin clouds, far hills. The ground is the same light, further down. */
const SKY = {
  vertexShader: `varying vec3 vDir;void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `varying vec3 vDir;uniform vec3 sun;uniform float time;${NOISE}
  void main(){
    vec3 d=normalize(vDir),haze=vec3(.996,.878,.812);float h=d.z,a=max(dot(d,sun),0.);
    vec3 c=mix(haze,vec3(.945,.678,.592),smoothstep(0.,.62,h));
    c=mix(c,vec3(.949,.741,.659),smoothstep(0.,-.42,h));
    if(h>0.){float f=cloud(d.xy/(h+.16)*vec2(.8,1.)+time*.006);c=mix(c,vec3(1.,.945,.905),smoothstep(.46,.8,f)*smoothstep(.02,.2,h)*.7);}
    float w=atan(d.y,d.x);vec2 r=vec2(cos(w),sin(w));
    float far=.028+.075*cloud(r*4.+3.),near=.012+.05*cloud(r*6.5+9.);
    c=mix(c,vec3(.965,.757,.678),smoothstep(far+.002,far-.002,h)*smoothstep(-.012,.03,h));
    c=mix(c,vec3(.925,.647,.573),smoothstep(near+.002,near-.002,h)*smoothstep(-.012,.035,h));
    c+=vec3(1.,.8,.6)*(pow(a,9.)*.14+pow(a,90.)*.16);c=mix(min(c,vec3(.995,.95,.89)),vec3(1.,.995,.97),smoothstep(.9975,.9985,a)*smoothstep(near,near+.004,h));
    gl_FragColor=vec4(c,1.);}`,
};

/* The people: small standing figures that always face the eye. They never leave the road, and they travel with the visitor
   (ride: how far that is), so what an arch does to them is seen as they pass it, and the way back undoes it.
   seed: place on the road, size, side, character */
const PEOPLE = `attribute vec4 seed;uniform sampler2D road;uniform float time,ride,moved,flat_,gate[6];varying float vOn,vShine,vAlpha;varying vec2 vAt;invariant gl_Position;
  vec3 spot(float s,out vec2 n){float f=clamp(s,0.,1.)*511.,a=min(510.,floor(f));vec3 p=texelFetch(road,ivec2(int(a),0),0).xyz,q=texelFetch(road,ivec2(int(a)+1,0),0).xyz;vec2 d=normalize(q.xy-p.xy);n=vec2(-d.y,d.x);return mix(p,q,f-a);}
  void main(){
    float s=fract(seed.x+moved);vec2 n;vec3 c=spot(s,n);
    // 1 lights them; at 2 the wrong ones go dark again, and are gone before the next arch
    float lit=smoothstep(gate[0]-.012,gate[0]+.012,s),wrong=seed.w<.34?1.:0.,off=wrong*smoothstep(gate[1]-.008,gate[1]+.012,s),gone=wrong*smoothstep(gate[1]+.02,gate[1]+.05,s);
    // 4 sets them in three clear lanes; past 5 they shine, past 6 they grow
    float lanes=smoothstep(gate[3]-.04,gate[3]+.02,s),side=mix((seed.z-.5)*2.,floor(seed.z*2.999)-1.,lanes)*2.75;
    c.xy+=n*(side+sin(time*.5+seed.x*60.)*.22*(1.-lit));
    vOn=lit*(1.-off);vShine=vOn*smoothstep(gate[4]-.02,gate[4]+.02,s);
    float size=1.18*(.85+.35*seed.y)*(1.+.12*vShine+.4*vOn*smoothstep(gate[5]-.02,gate[5]+.02,s))*(1.-gone)*smoothstep(.012,.028,s)*smoothstep(1.,.985,s);
    c.z+=size*.5*(1.-flat_)+.05+abs(sin(time*4.+ride*260.+seed.y*80.))*.05;
    vec4 mv=viewMatrix*vec4(c,1.);mv.xy+=position.xy*size*2.;
    vAlpha=smoothstep(1.5,3.,-mv.z);vAt=position.xy*2.;gl_Position=projectionMatrix*mv;
    // a little nearer for the depth test only: the road must not cut the light at their feet
    vec4 nearer=projectionMatrix*vec4(mv.xy,min(mv.z+.7,-.4),1.);gl_Position.z=nearer.z/nearer.w*gl_Position.w;}`;

/** Rows of three across the road, a little out of step, so that nobody walks through anybody.
    order(moved): puts the furthest along first, so that the soft edge of a near one lies over those behind. moved: as in the shader */
function walkers(count: number) {
  const figures = crowd(count),
    seed = figures.attributes.seed as T.InstancedBufferAttribute,
    rows = Math.ceil(count / 3),
    all = Array.from({ length: count }, (_, i) => {
      const lane = i % 3;
      return [(Math.floor(i / 3) + lane / 3 + 0.3 * seed.getX(i)) / rows, seed.getY(i), (lane + 0.2 + 0.6 * seed.getZ(i)) / 3, seed.getW(i)];
    }).sort((a, b) => b[0] - a[0]);
  let from = -1;
  const order = (moved: number) => {
    const end = 1 - (((moved % 1) + 1) % 1), // whoever began here is at the end of the road now
      first = Math.max(0, all.findIndex((one) => one[0] < end));
    if (first === from) return;
    from = first;
    all.forEach((_, i) => seed.setXYZW(i, ...(all[(first + i) % count] as [number, number, number, number])));
    seed.needsUpdate = true;
  };
  return { figures, order };
}

/** section: the long box. Its .why-stage sticks, and holds the canvas and one .why-stop for each arch and one for the end.
    Null without WebGL. lost: the graphics gave up later on. */
export function createRide(section: HTMLElement, road: Road, signal: AbortSignal, lost: () => void) {
  const stage = section.querySelector<HTMLElement>('.why-stage')!,
    words = section.querySelectorAll<HTMLElement>('.title, .why-stops'),
    canvas = section.querySelector<HTMLCanvasElement>('canvas')!,
    texts = [...section.querySelectorAll<HTMLElement>('.why-stop')],
    upright = matchMedia('(max-width: 900px) and (max-aspect-ratio: 1/1)'); // as in why.css
  let gl: T.WebGLRenderer;
  try {
    gl = new T.WebGLRenderer({ canvas, antialias: true });
  } catch {
    return null;
  }
  gl.toneMapping = T.ACESFilmicToneMapping;
  gl.toneMappingExposure = 1.08;
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = T.PCFShadowMap;

  const scene = new T.Scene(),
    eye = new T.PerspectiveCamera(42, 1, 0.3, 1400),
    fog = (scene.fog = new T.Fog('#fbdccd', 50, 190)),
    sunAt = new T.Vector3(-0.62, 0.7, 0.15).normalize();

  // what the lacquer mirrors: a warm room with a few big windows
  const mirrored = new T.Scene();
  mirrored.add(new T.Mesh(new T.SphereGeometry(40, 32, 16), new T.MeshBasicMaterial({ color: '#d9917f', side: T.BackSide })));
  (
    [
      ['#fff3ea', 7, 16, 5, 3, 17, 10],
      ['#ffb27a', 9, 5, 14, -19, 3, 7],
      ['#ffffff', 5, 20, 3, 0, -4, 22],
      ['#ffd9c8', 5, 5, 16, 19, 4, 5],
    ] as const
  ).forEach(([color, power, w, h, x, y, z]) => {
    const pane = new T.Mesh(new T.BoxGeometry(w, h, 0.1), new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(power) }));
    pane.position.set(x, y, z);
    pane.lookAt(0, 0, 0);
    mirrored.add(pane);
  });
  const pmrem = new T.PMREMGenerator(gl);
  scene.environment = pmrem.fromScene(mirrored, 0.04).texture;
  pmrem.dispose();

  const sun = new T.DirectionalLight('#ffe3cf', 2.7);
  sun.position.set(-34, 40, 62);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(light() ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -66, right: 66, top: 50, bottom: -50, near: 10, far: 170 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.28;
  sun.shadow.radius = 5;
  scene.add(sun);

  const time = { value: 0 },
    sky = new T.Mesh(
      new T.SphereGeometry(1000, 32, 24),
      new T.ShaderMaterial({ ...SKY, defines: { OCTAVES: light() ? 3 : 5 }, uniforms: { sun: { value: sunAt }, time }, side: T.BackSide, depthWrite: false, fog: false }),
    ),
    shadows = new T.Mesh(new T.PlaneGeometry(500, 500), new T.ShadowMaterial({ color: '#8a3436', opacity: 0.36, fog: false }));
  sky.renderOrder = -1;
  shadows.position.z = FLOOR;
  shadows.receiveShadow = true;
  scene.add(sky, shadows);

  const lacquer = (color: string) =>
    new T.MeshPhysicalMaterial({ color, metalness: 0.35, roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.16, envMapIntensity: 0.8 });
  const wine = lacquer('#5a0f1b'),
    blush = lacquer('#e58f7c'),
    bytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer,
    hand = new T.Group();
  const add = (part: Part, material: T.Material, to: T.Object3D) => {
    const shape = new T.BufferGeometry();
    shape.setAttribute('position', new T.BufferAttribute(Float32Array.from(new Int16Array(bytes(part.v)), (x) => x / 300), 3));
    shape.setAttribute('normal', new T.BufferAttribute(new Int8Array(bytes(part.n)), 3, true));
    shape.setIndex(new T.BufferAttribute(new Uint16Array(bytes(part.i)), 1));
    const m = new T.Mesh(shape, material);
    m.castShadow = m.receiveShadow = true;
    to.add(m);
  };
  road.main.forEach((p) => add(p, wine, scene));
  road.hand.forEach((p) => add(p, blush, hand));
  scene.add(hand);

  // the arches: a band as wide as the logo's own line, standing on the ground on both sides of the road
  const R = 5.7,
    r = 4.75,
    leg = 9,
    bow = new T.Shape();
  bow.moveTo(R, -leg);
  bow.lineTo(R, 0);
  bow.absarc(0, 0, R, 0, Math.PI, false);
  bow.lineTo(-R, -leg);
  bow.lineTo(-r, -leg);
  bow.lineTo(-r, 0);
  bow.absarc(0, 0, r, Math.PI, 0, true);
  bow.lineTo(r, -leg);
  const arch = new T.ExtrudeGeometry(bow, { depth: 1.7, bevelEnabled: true, bevelSize: 0.16, bevelThickness: 0.16, bevelSegments: 4, curveSegments: 56 });
  arch.translate(0, 0, -0.85);
  const arches = GATES.map((g) => {
      const m = new T.Mesh(
        arch,
        new T.MeshPhysicalMaterial({ color: '#dd8272', emissive: '#d04a4c', emissiveIntensity: 0, roughness: 0.3, metalness: 0.2, clearcoat: 0.8, envMapIntensity: 0.8 }),
      );
      m.castShadow = m.receiveShadow = true;
      const ahead = heading(g);
      m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3().crossVectors(UP, ahead), UP, ahead));
      m.position.copy(along(g));
      m.position.z += RISE;
      scene.add(m);
      return m;
    });

  const spots = new T.DataTexture(new Float32Array(TOP.flatMap((p) => [p.x, p.y, p.z, 1])), POINTS, 1, T.RGBAFormat, T.FloatType);
  spots.needsUpdate = true;
  const flat = { value: 0 },
    ride = { value: 0 },
    moved = { value: 0 }, // with the visitor, and a slow walk of their own
    uniforms = { road: { value: spots }, time, ride, moved, flat_: flat, gate: { value: GATES } },
    { figures, order } = walkers(upright.matches ? 330 : 480),
    // first the bodies, and the nearer one hides the one behind; then the light round them and the shadow at their feet
    bodies = new T.ShaderMaterial({ vertexShader: PEOPLE, fragmentShader: FIGURE.replace('if(a<.01)', 'if(core*vAlpha<.99)'), uniforms }),
    lights = new T.ShaderMaterial({ vertexShader: PEOPLE, fragmentShader: FIGURE, uniforms, transparent: true, depthWrite: false });
  for (const material of [bodies, lights]) {
    const people = new T.Mesh(figures, material);
    people.frustumCulled = false;
    scene.add(people);
  }

  let last = 0,
    shown = -2,
    first = true;
  const now = { at: 0 };
  let path: ReturnType<typeof createPath>;

  function size(sharp: number) {
    const W = canvas.clientWidth,
      H = canvas.clientHeight;
    if (!W || !H) return;
    gl.setPixelRatio(Math.min(devicePixelRatio, upright.matches ? sharp : 1.6));
    gl.setSize(W, H, false);
    eye.aspect = W / H;
    const tall = upright.matches;
    eye.fov = tall ? 56 : 42;
    eye.updateProjectionMatrix();
    // from above: the logo in the lower part of the picture, under the words
    const v = 2 * Math.tan((eye.fov * Math.PI) / 360),
      z = Math.max(89 / (tall ? 0.86 : 0.5) / (v * eye.aspect), 44 / (tall ? 0.4 : 0.44) / v);
    path = createPath(tall, new T.Vector3(0, z * v * (tall ? 0.09 : 0.18), z));
  }

  function draw(t: number) {
    const travel = section.offsetHeight - stage.offsetHeight,
      box = section.getBoundingClientRect(),
      aim = clamp(-box.top / travel) * LAST;
    if (travel <= 0) return false; // it is just being taken off the page
    // the page glides already: this only takes the edge off
    now.at += (aim - now.at) * (first ? 1 : 1 - Math.exp(-Math.min(120, t - last) * 0.0095));
    first = false;
    last = t;
    time.value = t / 1000;

    // the words go by the same clock as the ride: they leave as it sets off, the next ones come as it arrives, and all of it back again
    const step = Math.round(now.at);
    texts.forEach((el, i) => {
      const off = now.at - i,
        seen = 1 - (i === LAST ? smooth(0.03, 0.3, -off) : smooth(0.1, 0.44, Math.abs(off))); // the last line comes with the logo
      el.style.opacity = seen.toFixed(3);
      el.style.translate = `0 ${(clamp(off, -0.5, 0.5) * -70).toFixed(1)}px`;
      if (step !== shown) el.classList.toggle('on', i === step);
    });
    shown = step;
    passHeader(section, words);

    if (!path) return false;
    const at = now.at,
      up = risen(at);
    path(at, eye.position, eye.quaternion);
    ride.value = reached(at) - GATES[0];
    moved.value = (ride.value + time.value * 0.009 + 1) % 1;
    order(moved.value);
    eye.position.z += Math.sin(t * 0.0012) * 0.1 * (1 - up);
    sky.position.copy(eye.position);
    fog.near = 50 + up * 800;
    fog.far = 190 + smooth(0, 0.6, up) * 900;
    flat.value = smooth(0.3, 0.8, up);

    const away = 1 - smooth(LAST - 0.75, LAST - 0.2, at); // the customer's hand arrives as the eye goes up
    hand.visible = away < 0.995;
    hand.position.set(away * 44, away * -26, away * 5);
    hand.rotation.z = away * -0.5;
    arches.forEach((m, n) => {
      (m.material as T.MeshPhysicalMaterial).emissiveIntensity = 0.02 + 0.2 * bell((at - n) * 2.2);
      // only the ones just passed and just ahead: the others would stand in the way where the road turns back on itself
      const there = smooth(1.6, 1.1, n - at) * smooth(1, 0.86, at - n) * (1 - smooth(0.2, 0.55, up));
      m.visible = there > 0.01;
      m.scale.set(1, Math.max(0.001, there), 1);
    });
    gl.render(scene, eye);
    return Math.abs(aim - now.at) > 0.0008;
  }

  signal.addEventListener('abort', () => texts.forEach((el) => el.removeAttribute('style'))); // a plain list again
  play({ section, canvas, gl, scenes: [scene, mirrored], signal, lost, size, draw });
  return true;
}
