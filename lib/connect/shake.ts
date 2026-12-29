/* Connect as one drawing. It starts as the logo, made of loose strokes; with every field of the form a sixth of them flies to
   its place in the engraved handshake, and when the message is sent the hands shake.
   Styles: .connect in app/pages.css. Everything stops with the signal, when the page is left. */
import * as T from 'three';
import { clamp, smooth } from '../hero/hand';
import { play } from '../scene';

/** Made from public/assets/handshake.svg and the logo. n strokes, each with c places in the logo; v (16-bit, 40 to a unit) and i: their triangles.
    s: centre x, y, length, width, angle, whose hand, corners. t: x, y, angle, length in the logo, a spare, 1 in the pale part. */
type Drawing = { n: number; c: number; v: string; i: string; s: number[][]; t: number[][] };

const WIDE = 637, // the drawing, as in handshake.svg
  HIGH = 758,
  ANGLE = 30, // of the lens
  FIELDS = ['name', 'phone', 'email', 'company', 'interest', 'message'];

const VERTEX = `attribute vec2 corner;attribute float stroke,copy;uniform sampler2D places;uniform float at,time,shake,tap,wave;uniform vec2 words;varying float vA,vPale,vHot;
  vec4 row(int j){return texelFetch(places,ivec2(int(stroke+.5),j),0);}
  void main(){
    vec4 a=row(0),b=row(1),q=row(2+int(copy+.5));float r1=fract(b.z*7.31+copy*.37),r2=fract(b.w*5.17+copy*.61);vec2 loc=corner-a.xy;
    // the arms first, from both sides, and the fingers under the grip last: fingers under the two rings of the logo look like a heart
    float turn=clamp((a.y-abs(a.x-330.)*.5+120.)/840.,0.,1.)*.66+r1*.1,j=clamp((at*1.02-turn)/.14,0.,1.);j=j*j*(3.-2.*j);
    vec2 h=corner-vec2(318.,430.),n=h/vec2(340.,330.);float up=sin(shake*12.566)*(1.-shake),c=cos(up*.05),s=sin(up*.05);h=mat2(c,s,-s,c)*h;h.y+=up*16.;
    vec3 hands=vec3(h.x,-h.y,70.*max(0.,1.-dot(n,n))+(b.y<.5?26.:b.y>1.5?34.:0.));
    vec2 was=vec2(cos(b.x),sin(b.x)),is=vec2(cos(q.z),sin(q.z));
    vec2 e=(q.xy+is*dot(loc,was)/max(a.z,1.)*abs(q.w)*1.12+vec2(-is.y,is.x)*clamp(dot(loc,vec2(-was.y,was.x))/max(a.w,.8),-.6,.6)*(.36+.2*r2))*6.;
    vec3 logo=vec3(e.x,-e.y,sin(q.x*.075+time*.6)*26.+(r2-.5)*26.);
    vec3 p=mix(logo,hands,j)+j*(1.-j)*4.*vec3(cos(r1*40.),sin(r2*40.),1.3*sin(r1*20.)+.6)*150.*(.4+r2);p.z+=tap*20.*(1.-j)*r1;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    vA=mix(1.,copy>.5?0.:1.,smoothstep(.55,1.,j))*mix(1.,smoothstep(-54.,-20.,corner.x)*smoothstep(698.,665.,corner.x),j);
    vA*=smoothstep(words.x,words.y,gl_Position.y/gl_Position.w); // nothing behind the words
    vPale=(q.w>0.?1.:0.)*(1.-j);vHot=exp(-pow((length(a.xy-vec2(330.,470.))/420.-wave)*7.,2.))*j;
  }`;
const FRAGMENT = `varying float vA,vPale,vHot;void main(){gl_FragColor=vec4(mix(mix(vec3(1.),vec3(.93,.62,.55),vPale),vec3(1.,.52,.38),vHot),vA);}`;

function strokes({ n, c, v, i, s, t }: Drawing) {
  const bytes = (b: string) => Uint8Array.from(atob(b), (x) => x.charCodeAt(0)).buffer,
    corners = Float32Array.from(new Int16Array(bytes(v)), (x) => x / 40),
    stroke = new Float32Array(corners.length / 2),
    places = new Float32Array(n * (2 + c) * 4); // a row of centres, a row of angles, then a row for each place in the logo
  let q = 5,
    from = 0;
  const random = () => (q = (q * 16807) % 2147483647) / 2147483647;
  s.forEach((one, k) => {
    stroke.fill(k, from, (from += one[6]));
    places.set(one.slice(0, 4), k * 4);
    places.set([one[4], one[5], random(), random()], (n + k) * 4);
    for (let copy = 0; copy < c; copy++) {
      const [x, y, angle, length, , pale] = t[k * c + copy];
      places.set([x, y, angle, pale ? length : -length], ((2 + copy) * n + k) * 4);
    }
  });
  const shape = new T.InstancedBufferGeometry();
  shape.setAttribute('corner', new T.BufferAttribute(corners, 2));
  shape.setAttribute('stroke', new T.BufferAttribute(stroke, 1));
  shape.setAttribute('copy', new T.InstancedBufferAttribute(Float32Array.from({ length: c }, (_, k) => k), 1));
  shape.setIndex(new T.BufferAttribute(new Uint16Array(bytes(i)), 1));
  shape.instanceCount = c;
  const table = new T.DataTexture(places, n, 2 + c, T.RGBAFormat, T.FloatType);
  table.needsUpdate = true;
  return { shape, table };
}

const isFilled = (name: string, value: string) =>
  name === 'email' ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) : name === 'phone' ? value.replace(/\D/g, '').length > 6 : value.trim().length > 1;

/** section: holds .connect-art, with the canvas and the details (.connect-info), and the form. Null without WebGL. lost: the graphics gave up later on. */
export async function createShake(section: HTMLElement, signal: AbortSignal, lost: () => void) {
  const canvas = section.querySelector('canvas')!,
    words = section.querySelector<HTMLElement>('.connect-info')!,
    form = section.querySelector('form')!,
    answer = await fetch('/assets/logo-to-handshake.json', { signal });
  if (!answer.ok) return null;
  const { shape, table } = strokes(await answer.json());
  if (signal.aborted) return null;
  let gl: T.WebGLRenderer;
  try {
    gl = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  } catch {
    return null;
  }
  const scene = new T.Scene(),
    eye = new T.PerspectiveCamera(ANGLE, 1, 10, 9000),
    look = { places: { value: table }, at: { value: 0 }, time: { value: 0 }, shake: { value: 0 }, tap: { value: 0 }, wave: { value: -9 }, words: { value: new T.Vector2(1, 0.9) } },
    drawing = new T.Mesh(shape, new T.ShaderMaterial({ uniforms: look, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide }));
  drawing.frustumCulled = false;
  scene.add(drawing);

  /* ---------- The form ---------- */
  let filled = 0,
    sentAt = 0, // 0: not sent
    tap = 0;
  const count = () => {
    const data = new FormData(form);
    filled = FIELDS.filter((name) => isFilled(name, String(data.get(name) ?? ''))).length / FIELDS.length;
  };
  form.addEventListener('input', () => { sentAt = 0; tap = 1; count(); }, { signal });
  // ContactForm empties itself only when the message has really gone
  form.addEventListener('reset', () => {
    sentAt = performance.now();
    if (canvas.getBoundingClientRect().bottom < innerHeight * 0.3) section.scrollIntoView({ behavior: 'smooth' }); // phones: the hands are above the form
  }, { signal });
  count(); // the browser may have kept what was typed

  const mouse = { x: 0, y: 0 };
  section.addEventListener('pointermove', (e) => { mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5; }, { signal });

  /* ---------- The picture ---------- */
  let last = 0,
    first = true;
  function size() {
    const W = canvas.clientWidth,
      H = canvas.clientHeight;
    if (!W || !H) return;
    gl.setPixelRatio(Math.min(devicePixelRatio, 2));
    gl.setSize(W, H, false);
    // the hands stand on the lower edge as wide as the panel, or smaller where the words leave less room; the sleeves may fade out beside the words
    const top = words.getBoundingClientRect().bottom - canvas.getBoundingClientRect().top,
      scale = Math.min(W / WIDE, (H - top) / (HIGH * 0.8)),
      middle = H - (HIGH - 430 + 14) * scale; // 430: the middle of the grip in the drawing
    eye.aspect = W / H;
    eye.position.z = H / scale / 2 / Math.tan((ANGLE / 2) * (Math.PI / 180));
    eye.setViewOffset(W, H, 0, H / 2 - middle, W, H);
    look.words.value.set(1 - (2 * top) / H, 1 - (2 * (top + 90 * scale)) / H);
  }

  function draw(t: number) {
    const d = first ? 1e4 : Math.min(100, t - last),
      ease = (speed: number) => 1 - Math.exp(-d * speed),
      since = sentAt ? (t - sentAt) / 1000 : 0,
      aim = sentAt ? 1 : filled * 0.86;
    look.at.value += (aim - look.at.value) * ease(sentAt ? 0.0022 : 0.003);
    tap *= Math.exp(-d * 0.006);
    look.tap.value += (tap - look.tap.value) * ease(0.013);
    look.time.value = t / 1000;
    look.shake.value = clamp((since - 1.6) / 1.4);
    look.wave.value = since > 2.4 ? (((since - 2.4) * 0.35) % 1.8) - 0.2 : -9;
    drawing.rotation.x += (Math.sin(t * 0.00035) * 0.05 + mouse.y * 0.2 - drawing.rotation.x) * ease(0.0035);
    drawing.rotation.y += (Math.sin(t * 0.00028) * 0.13 + mouse.x * 0.35 - drawing.rotation.y) * ease(0.0035);
    first = false;
    last = t;
    gl.render(scene, eye);
    return Math.abs(aim - look.at.value) > 0.001 || tap > 0.01 || (since > 0 && since < 4);
  }

  play({ section: canvas, canvas, gl, scenes: [scene], signal, lost, size, draw });
  return true;
}
