/* What the 3D of a sticky section always needs: when to draw, when to rest, and how to leave nothing behind. */
import * as T from 'three';
import { clamp } from './hero/hand';
import { light } from './iphone';

/** Soft random shapes for shaders: cloud(p) gives 0 to 1. */
export const NOISE = `
#ifndef OCTAVES
#define OCTAVES 5
#endif
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float cloud(vec2 p){float a=.484375/(1.-exp2(-float(OCTAVES))),s=0.;for(int i=0;i<OCTAVES;i++){s+=a*noise(p);p=p*2.03+17.1;a*=.5;}return s;}`;

/** A small standing figure on a card, its light and its shadow. The vertex shader gives vAt (-1 to 1 on the card), vAlpha,
    vOn (0 a stranger, 1 one of ours) and vShine; seen from above (flat_ 1) it is a dot. */
export const FIGURE = `uniform float flat_;varying float vOn,vShine,vAlpha;varying vec2 vAt;
  void main(){
    float head=length(vAt-vec2(0.,.3))-.15,body=length(vec2(vAt.x,vAt.y-clamp(vAt.y,-.31,-.09)))-.185;
    float d=mix(min(head,body),length(vAt)-.3,flat_),w=max(fwidth(d),.001),core=1.-smoothstep(-w,w,d),halo=exp(-max(d,0.)*mix(11.,8.,vShine))*(.2+.26*vShine)*(1.-.5*flat_)*vOn*(1.-smoothstep(.75,1.,length(vAt)));
    vec3 c=mix(vec3(.45,.13,.17),mix(vec3(1.,.93,.88),vec3(1.,.985,.94),vShine),vOn);c*=1.-.1*smoothstep(-.1,.14,vAt.x)*core*(1.-flat_);
    float foot=(1.-smoothstep(.1,.34,length((vAt-vec2(.05,-.5))*vec2(1.,3.6))))*.34*(1.-flat_)*(1.-core);
    float a=max(core,halo);c=mix(c,vec3(.27,.04,.07),foot/(foot+a+.001));a=max(a,foot)*vAlpha;if(a<.01)discard;gl_FragColor=vec4(c,a);}`;

/** A card for each figure, with four random numbers of its own in the attribute seed. */
export function crowd(count: number, start = 5) {
  const figures = new T.InstancedBufferGeometry(),
    card = new T.PlaneGeometry(1, 1);
  let q = start;
  const random = () => (q = (q * 16807) % 2147483647) / 2147483647;
  figures.index = card.index;
  figures.setAttribute('position', card.attributes.position);
  figures.setAttribute('seed', new T.InstancedBufferAttribute(new Float32Array(count * 4).map(random), 4));
  figures.instanceCount = count;
  return figures;
}

/** When the footer comes the words go up with the page. They stay, and only fade where they reach the header, so that nothing runs under it. */
export function passHeader(section: HTMLElement, words: Iterable<HTMLElement>) {
  const leaving = section.getBoundingClientRect().bottom < innerHeight - 1,
    header = innerWidth < 1024 ? 76 : 90;
  for (const el of words) {
    const text = (el.querySelector('.on') ?? el).getBoundingClientRect(),
      gone = leaving ? clamp(((header - text.top) / Math.max(1, text.height) - 0.45) / 0.35) : 0, // a last scrap of a sentence goes too
      line = leaving ? header - el.getBoundingClientRect().top : 0, // where the header ends, counted from the top of the words
      mask = line > 0 ? `linear-gradient(transparent ${Math.round(line)}px, rgb(0 0 0 / ${(1 - gone).toFixed(2)}) ${Math.round(line + 36)}px)` : '';
    if (el.style.maskImage !== mask) el.style.maskImage = mask;
  }
}

/** How many points a phone's picture has for each of its own: up to SHARP; play() goes down a step when the phone can't keep up. */
export const SHARP = 2.5;
/** The same, on this phone. */
export const sharpest = () => (light() ? 2 : SHARP);
const PLAIN = 1.5;

type Play = {
  section: HTMLElement;
  canvas: HTMLCanvasElement;
  gl: T.WebGLRenderer;
  scenes: T.Scene[];
  signal: AbortSignal;
  /** the graphics gave up later on */
  lost: () => void;
  /** sharp: the most points for each of the screen's own, on phones */
  size: (sharp: number) => void;
  /** draws one picture; true while it is still on its way somewhere */
  draw: (time: number) => boolean;
};

/** Draws while the section is on screen: every frame on the way, 30 pictures a second at rest. Stops with the signal. */
export function play({ section, canvas, gl, scenes, signal, lost, size, draw }: Play) {
  let raf = 0,
    resting = 0,
    near = false,
    sharp = sharpest(),
    before = 0,
    slow = 0;
  const calm = light(); // on iPhones the step down waits for the end of the move: a new canvas in the middle of one is a jump
  const late = calm ? 38 : 30; // Low Power Mode on an iPhone gives a picture every 33 ms: that alone is not slow
  const wake = () => {
    if (!raf && near && !document.hidden && !signal.aborted) raf = requestAnimationFrame(frame);
  };
  function frame(time: number) {
    raf = 0;
    const moving = draw(time),
      took = time - before;
    before = moving ? time : 0;
    // twenty slow pictures more than quick ones: fewer points, once and for all
    if (moving && took < 400 && !(calm && slow > 20)) slow = Math.max(0, slow + (took > late ? 1 : -1));
    if (slow > 20 && sharp > PLAIN && !(calm && moving)) {
      sharp -= 0.5;
      slow = 0;
      size(sharp);
      draw(time);
    }
    clearTimeout(resting);
    if (moving) wake();
    else resting = window.setTimeout(wake, 22);
  }
  addEventListener('scroll', wake, { passive: true, signal });
  document.addEventListener('visibilitychange', wake, { signal });
  const seen = new IntersectionObserver((all) => {
      near = all.at(-1)!.isIntersecting; // after a jump there can be two: only the last one still holds
      wake();
    }),
    sized = new ResizeObserver(() => {
      size(sharp);
      wake();
    });
  canvas.addEventListener('webglcontextlost', lost, { signal });
  signal.addEventListener('abort', () => {
    cancelAnimationFrame(raf);
    clearTimeout(resting);
    seen.disconnect();
    sized.disconnect();
    scenes.forEach((scene) => {
      scene.traverse((o) => {
        if (o instanceof T.DirectionalLight) o.dispose();
        if (!(o instanceof T.Mesh || o instanceof T.LineSegments)) return;
        o.geometry.dispose();
        const m = o.material as T.Material;
        if (m instanceof T.ShaderMaterial) Object.values(m.uniforms).forEach((u) => u.value instanceof T.Texture && u.value.dispose());
        m.dispose();
        if (o instanceof T.InstancedMesh) o.dispose();
      });
      scene.environment?.dispose();
    });
    gl.dispose();
    // the graphics card's memory goes back now, not whenever the browser gets round to it; not if the same canvas is used again
    setTimeout(() => {
      if (!canvas.isConnected) gl.forceContextLoss();
    });
  });
  size(sharp);
  draw(performance.now()); // the slow first picture, before anyone looks
  seen.observe(section);
  sized.observe(canvas);
}
