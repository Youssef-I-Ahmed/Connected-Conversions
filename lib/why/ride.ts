/* Why us as a ride. The logo lies down as a road, the visitor travels along it with the people it brings, and every arch
   is one reason: what happens to the people as they pass under it is what the words say. At the end the eye goes up,
   and the road turns out to be the handshake. Styles: app/why.css. Everything stops with the signal, when the page is left. */
import * as T from 'three';
import { clamp, mix } from '../hero/hand';
import { LINE } from './line';

type Part = { v: string; n: string; i: string };
/** public/assets/why-road.json: the solids of the logo laid down as a road. main is ours, hand is the customer's */
export type Road = { main: Part[]; hand: Part[] };

const FLOOR = -5,
  POINTS = 512,
  GATES = [0.11, 0.25, 0.4, 0.55, 0.7, 0.84], // where on the road each arch stands, 0 to 1
  BACK = 0.1, // how far before its arch the visitor stops
  LAST = GATES.length, // the stop after the last arch: the whole logo from above
  UP = new T.Vector3(0, 0, 1);

/** 0 at a, 1 at b, and soft at both ends */
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const bell = (x: number) => Math.exp(-x * x);

/** The top of the road, from its far end to the hand. It climbs in the middle, to pass over itself. */
const TOP = Array.from({ length: POINTS }, (_, i) => {
  const t = 1 - i / (POINTS - 1),
    f = t * (LINE.length / 2 - 1),
    a = Math.min(LINE.length / 2 - 2, Math.floor(f)) * 2,
    q = f - a / 2;
  return new T.Vector3(
    mix(LINE[a], LINE[a + 2], q) - 44.44,
    21.9 - mix(LINE[a + 1], LINE[a + 3], q),
    3.4 * bell((t - 0.47) / 0.15) - 2.4 * smooth(0.8, 1, t) - 1.1 * bell(t / 0.16) + 1.85,
  );
});
const along = (s: number, out: T.Vector3) => {
  const f = clamp(s) * (POINTS - 1),
    a = Math.min(POINTS - 2, Math.floor(f));
  return out.copy(TOP[a]).lerp(TOP[a + 1], f - a);
};

const NOISE = `
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float cloud(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+17.1;a*=.5;}return s;}`;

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

/* The people: small standing figures that always face the eye. seed: place on the road, pace, side, character */
const PEOPLE = {
  vertexShader: `attribute vec4 seed;uniform sampler2D road;uniform float time,flat_,gate[6];varying float vOn,vShine,vAlpha;varying vec2 vAt;
  vec3 spot(float s,out vec2 n){float f=clamp(s,0.,1.)*511.,a=min(510.,floor(f));vec3 p=texelFetch(road,ivec2(int(a),0),0).xyz,q=texelFetch(road,ivec2(int(a)+1,0),0).xyz;vec2 d=normalize(q.xy-p.xy);n=vec2(-d.y,d.x);return mix(p,q,f-a);}
  void main(){
    float s=fract(seed.x+time*.012*(.8+.4*seed.y));vec2 n;vec3 p=spot(s,n);float side=(seed.z-.5)*2.;
    // 1 brings them on to the road; at 2 the wrong ones go their own way
    float pull=smoothstep(gate[0]-.07,gate[0],s),leave=seed.w<.34?gate[1]:9.,off=smoothstep(leave,leave+.05,s);
    // 4 sets them in three clear lanes; past 5 they shine, past 6 they grow
    float lanes=smoothstep(gate[3]-.04,gate[3]+.02,s),lane=mix(side,floor(seed.z*2.999)-1.,lanes)*2.75;
    vec3 loose=vec3(p.xy+n*(side*(9.+14.*seed.y)+sign(side)*2.75)+vec2(sin(time*.3+seed.x*60.),cos(time*.27+seed.y*60.))*.8,${FLOOR.toFixed(1)});
    vec3 c=mix(loose,vec3(p.xy+n*lane,p.z),pull);c.z+=sin(pull*3.1416)*4.;
    c.xy+=n*sign(side)*off*pull*(6.+9.*seed.y);c.z=mix(c.z,${FLOOR.toFixed(1)},off*off*pull);
    vOn=pull*(1.-off);vShine=vOn*smoothstep(gate[4]-.02,gate[4]+.02,s);
    float size=1.18*(.85+.35*seed.y)*(1.+.12*vShine+.4*vOn*smoothstep(gate[5]-.02,gate[5]+.02,s));
    c.z+=size*.5*(1.-flat_)+.05+abs(sin(time*5.+seed.x*80.))*.05;
    vec4 mv=viewMatrix*vec4(c,1.);mv.xy+=position.xy*size*2.;
    vAlpha=smoothstep(0.,.02,s)*smoothstep(1.,.96,s)*(1.-.5*off)*smoothstep(1.5,5.,-mv.z);vAt=position.xy*2.;gl_Position=projectionMatrix*mv;
    // a little nearer for the depth test only: the road must not cut the light at their feet
    vec4 nearer=projectionMatrix*vec4(mv.xy,min(mv.z+1.1,-.4),1.);gl_Position.z=nearer.z/nearer.w*gl_Position.w;}`,
  fragmentShader: `uniform float flat_;varying float vOn,vShine,vAlpha;varying vec2 vAt;
  void main(){
    float head=length(vAt-vec2(0.,.3))-.15,body=length(vec2(vAt.x,vAt.y-clamp(vAt.y,-.31,-.09)))-.185;
    float d=mix(min(head,body),length(vAt)-.3,flat_),w=fwidth(d),core=1.-smoothstep(-w,w,d),halo=exp(-max(d,0.)*mix(11.,8.,vShine))*(.2+.26*vShine)*(1.-.5*flat_)*vOn*(1.-smoothstep(.75,1.,length(vAt)));
    vec3 c=mix(vec3(.45,.13,.17),mix(vec3(1.,.93,.88),vec3(1.,.985,.94),vShine),vOn);c*=1.-.1*smoothstep(-.1,.14,vAt.x)*core*(1.-flat_);
    float foot=(1.-smoothstep(.1,.34,length((vAt-vec2(.05,-.5))*vec2(1.,3.6))))*.34*(1.-flat_)*(1.-core);
    float a=max(core,halo);c=mix(c,vec3(.27,.04,.07),foot/(foot+a+.001));a=max(a,foot)*vAlpha;if(a<.01)discard;gl_FragColor=vec4(c,a);}`,
};

/** section: the long box. Its .why-stage sticks, and holds the canvas and one .why-stop for each arch and one for the end.
    Null without WebGL. lost: the graphics gave up later on. */
export function createRide(section: HTMLElement, road: Road, signal: AbortSignal, lost: () => void) {
  const stage = section.querySelector<HTMLElement>('.why-stage')!,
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
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -66, right: 66, top: 50, bottom: -50, near: 10, far: 170 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.28;
  sun.shadow.radius = 5;
  scene.add(sun);

  const time = { value: 0 },
    sky = new T.Mesh(
      new T.SphereGeometry(1000, 32, 24),
      new T.ShaderMaterial({ ...SKY, uniforms: { sun: { value: sunAt }, time }, side: T.BackSide, depthWrite: false, fog: false }),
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
  const a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3(),
    arches = GATES.map((g) => {
      const m = new T.Mesh(
        arch,
        new T.MeshPhysicalMaterial({ color: '#dd8272', emissive: '#d04a4c', emissiveIntensity: 0, roughness: 0.3, metalness: 0.2, clearcoat: 0.8, envMapIntensity: 0.8 }),
      );
      m.castShadow = m.receiveShadow = true;
      along(g, a);
      along(g + 0.004, b);
      const ahead = b.clone().sub(a).setZ(0).normalize();
      m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3().crossVectors(UP, ahead), UP, ahead));
      m.position.copy(a);
      m.position.z += 1.4;
      scene.add(m);
      return m;
    });

  const count = upright.matches ? 400 : 640,
    figures = new T.InstancedBufferGeometry(),
    card = new T.PlaneGeometry(1, 1);
  let q = 5;
  const random = () => (q = (q * 16807) % 2147483647) / 2147483647;
  figures.index = card.index;
  figures.setAttribute('position', card.attributes.position);
  figures.setAttribute('seed', new T.InstancedBufferAttribute(new Float32Array(count * 4).map(random), 4));
  figures.instanceCount = count;
  const spots = new T.DataTexture(new Float32Array(TOP.flatMap((p) => [p.x, p.y, p.z, 1])), POINTS, 1, T.RGBAFormat, T.FloatType);
  spots.needsUpdate = true;
  const flat = { value: 0 },
    people = new T.Mesh(
      figures,
      new T.ShaderMaterial({ ...PEOPLE, uniforms: { road: { value: spots }, time, flat_: flat, gate: { value: GATES } }, transparent: true, depthWrite: false }),
    );
  people.frustumCulled = false;
  scene.add(people);

  let raf = 0,
    resting = 0,
    last = 0,
    shown = -1,
    near = false,
    first = true,
    moving = false;
  const now = { at: 0 },
    turn = new T.Quaternion(),
    turned = new T.Quaternion(),
    m4 = new T.Matrix4();

  function size() {
    const W = canvas.clientWidth,
      H = canvas.clientHeight;
    if (!W || !H) return;
    gl.setPixelRatio(Math.min(devicePixelRatio, upright.matches ? 2 : 1.6));
    gl.setSize(W, H, false);
    eye.aspect = W / H;
    eye.fov = upright.matches ? 56 : 42;
    eye.updateProjectionMatrix();
  }

  const wake = () => {
    if (!raf && near && !document.hidden && !signal.aborted) raf = requestAnimationFrame(frame);
  };
  function frame(t: number) {
    raf = 0;
    draw(t);
    // travelling: every frame. At rest only the people walk: 30 pictures a second are plenty
    clearTimeout(resting);
    if (moving) wake();
    else resting = window.setTimeout(wake, 22);
  }
  function draw(t: number) {
    const travel = section.offsetHeight - stage.offsetHeight,
      aim = clamp(-section.getBoundingClientRect().top / travel) * LAST,
      step = Math.round(aim);
    if (step !== shown) {
      shown = step;
      texts.forEach((el, i) => el.classList.toggle('on', i === step));
    }
    // the page glides already: this only takes the edge off
    now.at += (aim - now.at) * (first ? 1 : 1 - Math.exp(-Math.min(120, t - last) * 0.0095));
    first = false;
    last = t;
    moving = Math.abs(aim - now.at) > 0.0008;
    time.value = t / 1000;

    const tall = upright.matches,
      at = now.at,
      i = Math.min(LAST - 2, Math.floor(at)),
      up = smooth(LAST - 0.9, LAST, at),
      s = (at < LAST - 1 ? mix(GATES[i], GATES[i + 1], at - i) : GATES[LAST - 1] + 0.09 * (at - LAST + 1)) - BACK;
    // on the road: a little behind and above the people, looking through the next arch
    along(s, a);
    along(s + BACK * 0.62, b);
    along(s + BACK, c);
    const ahead = c.clone().sub(a).setZ(0).normalize(),
      from = a.clone().addScaledVector(ahead, tall ? -6.4 : -5.5);
    from.z = Math.max(from.z, c.z - 1) + (tall ? 6.4 : 4.9) + Math.sin(t * 0.0012) * 0.1;
    b.lerp(c, 0.5).setZ(c.z + (tall ? 6.2 : 5.6 + 0.9 * clamp(1 - at)));
    turn.setFromRotationMatrix(m4.lookAt(from, b, UP));
    // from above: the logo in the lower part of the picture, under the words
    const v = 2 * Math.tan((eye.fov * Math.PI) / 360),
      z = Math.max(89 / (tall ? 0.86 : 0.5) / (v * eye.aspect), 44 / (tall ? 0.4 : 0.5) / v),
      y = z * v * (tall ? 0.09 : 0.14);
    turned.setFromRotationMatrix(m4.lookAt(a.set(0, y, z), b.set(0, y, 0), c.set(0, 1, 0)));
    eye.position.copy(from).lerp(a, up);
    eye.position.z += Math.sin(up * Math.PI) * 14;
    eye.quaternion.copy(turn).slerp(turned, up);
    sky.position.copy(eye.position);
    fog.near = 50 + up * 800;
    fog.far = 190 + up * 900;
    flat.value = smooth(0.3, 0.8, up);

    const away = 1 - smooth(LAST - 0.9, LAST - 0.25, at); // the customer's hand arrives as the eye goes up
    hand.visible = away < 0.995;
    hand.position.set(away * 44, away * -26, away * 5);
    hand.rotation.z = away * -0.5;
    arches.forEach((m, n) => {
      (m.material as T.MeshPhysicalMaterial).emissiveIntensity = 0.02 + 0.2 * bell((at - n) * 2.2);
      // only the ones just passed and just ahead: the others would stand in the way where the road turns back on itself
      const there = smooth(1.6, 1.1, n - at) * smooth(1, 0.86, at - n) * (1 - smooth(0.25, 0.7, up));
      m.visible = there > 0.01;
      m.scale.set(1, Math.max(0.001, there), 1);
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
    [scene, mirrored].forEach((world) =>
      world.traverse((o) => {
        if (!(o instanceof T.Mesh)) return;
        o.geometry.dispose();
        (o.material as T.Material).dispose();
      }),
    );
    spots.dispose();
    scene.environment?.dispose();
    sun.dispose();
    gl.dispose();
  });
  size();
  draw(performance.now()); // the slow first picture, before anyone looks
  seen.observe(section);
  sized.observe(canvas);
  return true;
}
