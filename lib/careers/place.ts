/* Careers as one crowd. People are all over the square; they gather in four groups, the fingers of a hand; then they stand as
   the logo, where one place is still empty and lit. The last scroll is yours: you step in, and it goes through everyone.
   Styles: app/place.css. Everything stops with the signal, when the page is left. */
import * as T from 'three';
import { clamp, mix, smooth } from '../hero/hand';
import { FINGERS, LOOP, PALE } from '../hero/hand-data';
import { motion } from '../motion-config';
import { between, CX, CY } from '../journey/road';
import { NOISE, passHeader, play } from '../scene';

type Spot = [number, number];

const LAST = 3, // 0 the square, 1 four groups, 2 the empty place, 3 the logo
  STEP = 2.15, // from one person to the next
  WISH: Spot = [-21.4, 8.6]; // about where the empty place is, in the customer's hand

const outline = (d: number[]) => {
    const p: Spot[] = [];
    for (let i = 0; i < d.length; i += 5) p.push([d[i] - CX, d[i + 1] - CY]);
    return p;
  },
  OURS = [LOOP, ...FINGERS].map(outline),
  THEIRS = [outline(PALE)];

/** Is this spot in one of the shapes, and not too near its edge? */
const within = (shapes: Spot[][], x: number, z: number, edge: number) =>
  shapes.some((p) => {
    let inside = false,
      near = 1e9;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const [ax, az] = p[i],
        [bx, bz] = p[j],
        t = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2 || 1));
      near = Math.min(near, Math.hypot(ax + (bx - ax) * t - x, az + (bz - az) * t - z));
      if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inside = !inside;
    }
    return inside && near >= edge;
  });

/* Everyone has three spots: in the square, in a group, in the logo. at runs from 0 to 2; late: who leaves first. */
const WALK = `attribute vec4 first,then;attribute vec3 tone;uniform float at,time,big,wave;uniform vec2 heart;varying vec2 vAt;varying vec3 vTone;varying float vFar;
  vec4 spot(){
    float late=then.z*.55,a=clamp((at-late)/.45,0.,1.),b=clamp((at-1.-late)/.45,0.,1.);a=a*a*(3.-2.*a);b=b*b*(3.-2.*b);
    float r=fract(first.x*7.31+first.y*3.17),idle=1.-a;vec2 c=mix(mix(first.xy,first.zw,a),then.xy,b);c+=idle*vec2(sin(time*.22+r*60.),cos(time*.19+r*90.))*3.5;
    float go=max(a*(1.-a),b*(1.-b))*4.+idle*.5,w=length(c-heart)-wave,up=exp(-w*w*.05);
    return vec4(c.x,abs(sin(time*6.+r*40.))*.16*go*big+up*1.5,c.y,up);
  }`;
const BODY = {
  vertexShader: `${WALK}void main(){vec4 c=spot();float s=big*then.w;c.y+=s*.5;vec4 mv=viewMatrix*vec4(c.xyz,1.);mv.xy+=position.xy*s*2.;vAt=position.xy*2.;vTone=mix(tone,vec3(.89,.27,.16),c.w*.6);vFar=-mv.z;gl_Position=projectionMatrix*mv;}`,
  fragmentShader: `varying vec2 vAt;varying vec3 vTone;varying float vFar;uniform vec2 haze;uniform vec3 air;void main(){
    float head=length(vAt-vec2(0.,.3))-.15,body=length(vec2(vAt.x,vAt.y-clamp(vAt.y,-.31,-.09)))-.185,d=min(head,body),w=fwidth(d),a=1.-smoothstep(-w,w,d);if(a<.02)discard;
    vec3 n=normalize(head<body?vec3(vAt.x/.15,(vAt.y-.3)/.15,.9):vec3(vAt.x/.185,.2,.9));
    vec3 c=vTone*(.62+.5*max(dot(n,normalize(vec3(-.5,.6,.7))),0.));gl_FragColor=vec4(mix(c,air,smoothstep(haze.x,haze.y,vFar)),a);}`,
};
const SHADOW = {
  vertexShader: `${WALK}void main(){vec4 c=spot();float s=big*then.w;vec2 d=normalize(vec2(.8,.42)),e=vec2(-d.y,d.x),o=d*(position.y+.5)*s*1.5+e*position.x*s*.62;vAt=position.xy;vTone=tone;
    vec4 mv=viewMatrix*vec4(c.x+o.x,.06,c.z+o.y,1.);vFar=-mv.z;gl_Position=projectionMatrix*mv;}`,
  fragmentShader: `varying vec2 vAt;varying float vFar;uniform vec2 haze;void main(){
    float d=min(length((vAt-vec2(0.,.27))*vec2(1.,1.2))-.13,length(vec2(vAt.x*.8,vAt.y-clamp(vAt.y,-.42,.02)))-.17);
    float a=(1.-smoothstep(-.05,.07,d))*.21*(1.-.45*(vAt.y+.5))*(1.-smoothstep(haze.x,haze.y,vFar));if(a<.01)discard;gl_FragColor=vec4(.2,.03,.05,a);}`,
};
const GROUND = {
  vertexShader: `varying vec3 vSpot;varying float vFar;void main(){vec4 p=modelMatrix*vec4(position,1.),m=viewMatrix*p;vSpot=p.xyz;vFar=-m.z;gl_Position=projectionMatrix*m;}`,
  fragmentShader: `varying vec3 vSpot;varying float vFar;uniform vec2 heart,haze;uniform float on,time;uniform vec3 air;${NOISE}void main(){
    float r=length(vSpot.xz-vec2(-10.,-6.)),d=length(vSpot.xz-heart),beat=fract(time*.4);
    vec3 c=mix(vec3(.957,.851,.812),vec3(.918,.765,.718),smoothstep(20.,190.,r)*.75)-.012*cloud(vSpot.xz*.12);c=mix(c,air,smoothstep(haze.x*1.2,haze.y*1.4,vFar));
    c=mix(c,vec3(1.,.97,.93),on*exp(-d*d*.09)*.9);
    float ring=smoothstep(.22,0.,abs(d-2.5))+.6*smoothstep(.16,0.,abs(d-2.5-beat*5.))*(1.-beat);gl_FragColor=vec4(mix(c,vec3(.89,.36,.24),min(ring,1.)*on),1.);}`,
};
const LIGHT = {
  vertexShader: `varying float vUp;varying vec3 vFace,vEye;void main(){vUp=uv.y;vec4 m=modelViewMatrix*vec4(position,1.);vFace=normalMatrix*normal;vEye=-m.xyz;gl_Position=projectionMatrix*m;}`,
  fragmentShader: `varying float vUp;varying vec3 vFace,vEye;uniform float on;void main(){gl_FragColor=vec4(1.,.985,.95,pow(abs(dot(normalize(vFace),normalize(vEye))),1.6)*pow(1.-vUp,1.5)*.62*on);}`,
};

type Person = { first: Spot; then: Spot; end: Spot; late: number; tall: number; tone: string };

/** section: the long box. Its .place-stage sticks, and holds the canvas and one .place-stop for each text.
    Null without WebGL. lost: the graphics gave up later on. */
export function createPlace(section: HTMLElement, signal: AbortSignal, lost: () => void) {
  const stage = section.querySelector<HTMLElement>('.place-stage')!,
    words = section.querySelectorAll<HTMLElement>('.place-stops'),
    canvas = section.querySelector<HTMLCanvasElement>('canvas')!,
    texts = [...section.querySelectorAll<HTMLElement>('.place-stop')],
    upright = matchMedia('(max-width: 900px) and (max-aspect-ratio: 1/1)'); // as in place.css
  let gl: T.WebGLRenderer;
  try {
    gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch {
    return null;
  }
  const scene = new T.Scene(),
    eye = new T.PerspectiveCamera(38, 1, 1, 6000),
    air = new T.Vector3(0.969, 0.894, 0.867); // the colour far away, also behind the words in place.css
  scene.background = new T.Color('#f7e4dd');

  /* ---------- Who stands where ---------- */
  let q = 9;
  const random = () => (q = (q * 16807) % 2147483647) / 2147483647,
    spots: { at: Spot; theirs: boolean }[] = [];
  for (let z = -40, row = 0; z <= 40; z += STEP * 0.9, row++)
    for (let x = -78 + (row % 2) * STEP * 0.5; x <= 78; x += STEP) {
      const ours = within(OURS, x, z, 0.55);
      if (ours || within(THEIRS, x, z, 0.55)) spots.push({ at: [x, z], theirs: !ours });
    }
  const far = (a: Spot, b: Spot) => Math.hypot(a[0] - b[0], a[1] - b[1]),
    heart = spots.filter((s) => s.theirs).reduce((a, b) => (far(b.at, WISH) < far(a.at, WISH) ? b : a)).at,
    people: Person[] = [];
  spots.forEach(({ at, theirs }) => {
    if (far(at, heart) < STEP * 1.7) return;
    const group = Math.floor(random() * 4),
      along = (random() - 0.5) * 92,
      r = 18 + 150 * Math.sqrt(random()),
      turn = random() * Math.PI * 2,
      deep = Math.sin(turn) * r * 0.8;
    people.push({
      first: [Math.cos(turn) * r * 1.15, deep > 46 ? -deep : deep], // nobody right in front of the eye
      then: [(group - 1.5) * 15 + along * 0.42 + (random() - 0.5) * 8.6, along * 0.72 - 4],
      end: [at[0] + (random() - 0.5) * 0.35, at[1] + (random() - 0.5) * 0.35],
      late: 0.6 * random() + 0.4 * clamp((at[0] + 78) / 156), // the logo fills from the hand on
      tall: 0.9 + random() * 0.2,
      tone: theirs ? '#e79a86' : ['#5c1222', '#74182b', '#8d2338'][Math.floor(random() * 3)],
    });
  });

  const card = new T.PlaneGeometry(1, 1),
    shared = { time: { value: 0 }, big: { value: 3 }, haze: { value: new T.Vector2(90, 330) }, air: { value: air }, heart: { value: new T.Vector2(...heart) }, wave: { value: -99 } };
  function stand(list: Person[], order = 1) {
    const at = { value: 0 },
      own = (size: number, of: (p: Person) => number[]) => new T.InstancedBufferAttribute(new Float32Array(list.flatMap(of)), size),
      first = own(4, (p) => [...p.first, ...p.then]),
      then = own(4, (p) => [...p.end, p.late, p.tall]),
      tone = own(3, (p) => [1, 3, 5].map((i) => parseInt(p.tone.slice(i, i + 2), 16) / 255));
    [SHADOW, BODY].forEach((look, i) => {
      const g = new T.InstancedBufferGeometry();
      g.index = card.index;
      g.setAttribute('position', card.attributes.position);
      g.setAttribute('first', first);
      g.setAttribute('then', then);
      g.setAttribute('tone', tone);
      g.instanceCount = list.length;
      const m = new T.Mesh(g, new T.ShaderMaterial({ ...look, uniforms: { ...shared, at }, transparent: true, depthWrite: i === 1 }));
      m.frustumCulled = false;
      m.renderOrder = order + i;
      scene.add(m);
    });
    return { at, first, then };
  }
  const crowd = stand(people),
    // you: in the square with everyone, beside the groups, then in front of the empty place
    WAY: Spot[] = [[5, 34], [-34, 20], [heart[0] - 5, heart[1] - 2.6], heart],
    you = stand([{ first: [0, 0], then: [0, 0], end: [0, 0], late: 0, tall: 1.25, tone: '#e2442a' }], 6); // over the light

  const ring = { on: { value: 0 } },
    ground = new T.Mesh(new T.PlaneGeometry(6000, 6000), new T.ShaderMaterial({ ...GROUND, uniforms: { ...shared, ...ring } })),
    light = new T.Mesh(
      new T.CylinderGeometry(2.3, 2.9, 60, 40, 1, true),
      new T.ShaderMaterial({ ...LIGHT, uniforms: { on: { value: 0 } }, transparent: true, depthWrite: false, side: T.DoubleSide }),
    );
  ground.rotation.x = -Math.PI / 2;
  light.position.set(heart[0], 30, heart[1]);
  light.renderOrder = 5;
  scene.add(ground, light);

  /* ---------- The way of the eye ---------- */
  const FROM = [[-5, 6.5, 70], [-18, 60, 112], [heart[0] + 6, 25, heart[1] + 27], [0, 182, 136]].map((p) => new T.Vector3(...p)),
    TO = [[4, 5, 0], [2, 0, 2], [heart[0] + 1, 1.5, heart[1] - 3], [0, 0, 2]].map((p) => new T.Vector3(...p)),
    ASIDE = [0.12, 0.21, 0.2, 0.2], // how far the picture gives way to the words
    BACK = [1, 1.45, 1.15, 1.55]; // phones stand further off
  const again = matchMedia('(hover: none)').matches ? motion.touchEvery : 8;
  let last = 0,
    shown = -1,
    first = true,
    at = 0,
    done = 0;
  const from = new T.Vector3(),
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
    }
    passHeader(section, words);
    // the page glides already: this only takes the edge off
    at += (aim - at) * (first ? 1 : 1 - Math.exp(-Math.min(120, t - last) * 0.0095));
    first = false;
    last = t;
    shared.time.value = t / 1000;

    const tall = upright.matches,
      i = Math.min(LAST - 1, Math.floor(at)),
      f = smooth(0, 1, at - i),
      back = tall ? mix(BACK[i], BACK[i + 1], f) : Math.max(1, mix(1, 1.76 / eye.aspect, smooth(2, 3, at))), // further off where the picture is narrow
      open = smooth(0.3, 1, at);
    from.lerpVectors(FROM[i], FROM[i + 1], f);
    to.lerpVectors(TO[i], TO[i + 1], f);
    eye.position.copy(from).sub(to).multiplyScalar(back).add(to);
    eye.position.x += Math.sin(t * 0.0002) * 0.6;
    eye.position.y = Math.max(4, eye.position.y);
    eye.lookAt(to);
    const W = canvas.clientWidth,
      H = canvas.clientHeight;
    eye.setViewOffset(W, H, tall ? 0 : -between(ASIDE, at) * W, tall ? 0.16 * H : 0, W, H);

    shared.haze.value.set(mix(90, 260, open) * back, mix(330, 700, open) * back);
    shared.big.value = mix(3.2, 2.9, smooth(2, 3, at));
    crowd.at.value = Math.min(2, at);
    const walk = smooth(0.1, 0.9, at - i),
      [ax, az] = WAY[i],
      [bx, bz] = WAY[i + 1];
    // both of your later spots are where you are now: so you step along, but never stroll about like the others
    you.at.value = 1 + 0.45 * walk;
    you.first.setZ(0, mix(ax, bx, walk)).setW(0, mix(az, bz, walk));
    you.then.setXY(0, mix(ax, bx, walk), mix(az, bz, walk));
    you.first.needsUpdate = you.then.needsUpdate = true;
    const lit = smooth(1.5, 2, at);
    light.material.uniforms.on.value = lit;
    ring.on.value = lit * (1 - 0.75 * smooth(2.7, 3, at));
    // you are in: it goes through everyone, and again every eight seconds, on touch screens as often as everything else
    if (at < 2.93) done = t;
    shared.wave.value = done === t ? -99 : (((t - done) / 1000) % again) * 38 - 8;
    gl.render(scene, eye);
    return Math.abs(aim - at) > 0.0008;
  }

  play({ section, canvas, gl, scenes: [scene], signal, lost, size, draw });
  return true;
}
