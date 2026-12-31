/* Home hero, told by the scroll: an open hand at the end of the logo. One scroll brings the other end to it, the four
   fingers close, and the light runs from the grip along the whole loop; the next stands it up as the building.
   Styles: app/hero.css. Everything stops with the signal, when the page is left. */
import { clamp, createHand, smooth } from './hand';
import { motion } from '../motion-config';
import { pageTop } from './stops';

/** hero: the section that sticks. track: the long box around it. stage: where the drawing goes. Null without WebGL. */
export function createHero(track: HTMLElement, stage: HTMLElement, signal: AbortSignal) {
  const root = document.documentElement;
  const hero = track.querySelector<HTMLElement>('.hero')!,
    img = hero.querySelector<HTMLElement>('.hero-img')!,
    copy = hero.querySelector<HTMLElement>('.hero-copy')!;
  const canvas = document.createElement('canvas'),
    room = document.createElement('div');
  canvas.className = 'hero-hand';
  room.className = 'hero-room';
  const hand = createHand(canvas);
  if (!hand) return null;
  stage.replaceChildren(room, canvas);
  root.classList.add('hero-on');

  /** page positions: the hero's start, the grip, the building */
  const at = { top: 0, shut: 0, stop: 0 };
  const lean = { x: 0, y: 0, tx: 0, ty: 0 },
    ratio = 2408 / 1344,
    upright = matchMedia('(max-width: 1100px) and (max-aspect-ratio: 1/1)'), // as in hero.css
    TALL = { w: 1290, h: 3000, photo: { x: -661, y: 1508.4, w: 1984.9 } }, // hero-building-tall.webp, and where the wide photo lies in it
    born = performance.now();
  let W = 0,
    H = 0,
    phone = false,
    seen = 0, // the part of H that a phone's browser bars leave to see
    raf = 0,
    call = 0,
    near = 0,
    nearer = 0,
    grip = [0, 0];

  const size = () => {
    W = root.clientWidth;
    H = hero.offsetHeight;
    const w = img.offsetWidth,
      h = img.offsetHeight,
      tall = upright.matches,
      shape = tall ? TALL.w / TALL.h : ratio,
      s = Math.max(w / shape, h),
      small = W < 768 || tall;
    seen = Math.min(H, innerHeight);
    phone = small;
    const part = small ? seen / H : 1;
    const [px, py] = getComputedStyle(img)
      .objectPosition.split(' ')
      .map((v) => parseFloat(v) / 100 || 0);
    const photo = { x: img.offsetLeft + (w - s * shape) * px, y: img.offsetTop + (h - s) * py, w: s * shape, h: s };
    if (tall) {
      const r = s / TALL.h;
      photo.x += TALL.photo.x * r;
      photo.y += TALL.photo.y * r;
      photo.w = TALL.photo.w * r;
      photo.h = photo.w / ratio;
    }
    const wide = Math.min(0.45, (0.5 * W) / H / 2.06);
    grip = small ? [W * 0.22, seen * 0.72] : [W * 0.47, H * 0.66];
    hand.size(
      W,
      H,
      photo,
      small ? { x: 0.5, y: Math.max(0.66 * part, (345 + 0.21 * W) / H), h: (0.86 * W) / H / 2.06 } : { x: 0.675, y: 0.51, h: wide },
      small ? { x: 0.5, y: 0.56 * part, h: (1.5 * W) / H } : { x: 0.53, y: 0.54, h: 1.35 },
    );
    at.top = pageTop(track);
    at.stop = at.top + track.offsetHeight - H;
    at.shut = at.top + (at.stop - at.top) / 2;
  };

  const wake = () => {
    if (!raf && !signal.aborted) raf = requestAnimationFrame(frame);
  };
  let last = '',
    gone = false,
    lost = false;
  function frame(now: number) {
    raf = 0;
    // p: 0 the open hand, 1 the grip, 2 the building
    const p = clamp((scrollY - at.top) / (at.shut - at.top), 0, 2),
      a = clamp(p),
      b = clamp(p - 1);
    const done = lost || p > 1.9995,
      night = !lost && p < 1.68,
      state = `${night} ${done}`;
    if (state !== last) {
      last = state;
      root.classList.toggle('hero-night', night);
      root.classList.toggle('hero-flat', done);
    }
    // the words step aside while the hand is close, and while the building takes their ground
    const words = lost
      ? 1
      : p < 1
        ? Math.max(1 - smooth(0.02, 0.14, p), phone ? smooth(0.88, 1, p) : smooth(0.8, 0.97, p))
        : Math.max(1 - smooth(1.02, 1.2, p), smooth(1.8, 1.98, p));
    copy.style.opacity = words > 0.999 ? '' : words.toFixed(3);
    copy.style.visibility = words < 0.01 ? 'hidden' : '';
    room.style.opacity = (1 - smooth(1.5, 1.84, p)).toFixed(3);
    canvas.style.opacity = (1 - smooth(1.8, 1.99, p)).toFixed(3);
    if (done !== gone) {
      gone = done;
      canvas.style.visibility = room.style.visibility = done ? 'hidden' : '';
    }
    if (done) return;
    lean.x += (lean.tx - lean.x) * 0.07;
    lean.y += (lean.ty - lean.y) * 0.07;
    nearer += (near - nearer) * 0.08;
    // waiting, the fingers beckon: a ripple every few seconds, or when the mouse comes to the hand
    const t = (now - born) / 1000,
      since = call ? (now - call) / 1000 : 9;
    const shut = [0, 1, 2, 3].map((i) => {
      const s = 0.36 + (3 - i) * 0.045,
        v = smooth(s, s + 0.15, a),
        wave = Math.sin(Math.PI * clamp((since - (3 - i) * 0.13) / 0.9)) * 0.42;
      return (
        v + (1 - v) * (1 - smooth(0, 0.1, a)) * Math.min(0.62, wave + nearer * 0.5 + 0.05 + 0.05 * Math.sin(t * 1.3 - i * 0.7))
      );
    });
    hand!.draw({
      come: smooth(0.03, 0.4, a),
      shut,
      // the way in and out is longer on phones: there it fills the screen, and a fast one feels like a lunge
      near: phone ? smooth(0, 0.42, a) * (1 - smooth(0.52, 0.98, a)) : smooth(0.02, 0.3, a) * (1 - smooth(0.56, 0.9, a)),
      run: a < 0.55 ? -0.2 : ((a - 0.55) / 0.43) * 1.25,
      glow: smooth(0.55, 0.62, a),
      land: smooth(0.02, 0.6, b),
      time: t,
      lean: [lean.x, lean.y],
    });
    if (since > 2) call = 0;
    if (!document.hidden && scrollY < at.stop) {
      if ((p > 0 && p < 1) || p > 1) wake();
      else idle();
    }
  }
  // at rest it only breathes: 30 pictures a second are plenty
  let resting = 0;
  const idle = () => {
    clearTimeout(resting);
    resting = window.setTimeout(wake, call || Math.abs(near - nearer) > 0.01 || Math.abs(lean.tx - lean.x) > 0.01 ? 0 : 22);
  };

  addEventListener('scroll', wake, { passive: true, signal });
  document.addEventListener('visibilitychange', wake, { signal });
  if (matchMedia('(hover: hover)').matches) {
    hero.addEventListener(
      'pointermove',
      (e) => {
        lean.tx = (e.clientX / W) * 2 - 1;
        lean.ty = (e.clientY / H) * 2 - 1;
        near = smooth(0.26, 0.06, Math.hypot(e.clientX - grip[0], e.clientY - grip[1]) / H);
        wake();
      },
      { passive: true, signal },
    );
    hero.addEventListener(
      'pointerleave',
      () => {
        near = 0;
        lean.tx = lean.ty = 0;
        wake();
      },
      { signal },
    );
  }
  const beckon = window.setInterval(() => {
    if (document.hidden || scrollY >= 4 || document.querySelector('.header[data-menu]')) return;
    call = performance.now();
    wake();
  }, matchMedia('(hover: none)').matches ? motion.touchEvery * 1000 : 5000);
  let later = 0;
  addEventListener(
    'resize',
    () => {
      clearTimeout(later);
      later = window.setTimeout(() => {
        if (root.clientWidth === W && hero.offsetHeight === H && Math.min(H, innerHeight) === seen) return;
        size();
        wake();
      }, 100);
    },
    { signal },
  );
  // the graphics gave up: the hero as designed
  canvas.addEventListener(
    'webglcontextlost',
    () => {
      lost = true;
      wake();
    },
    { signal },
  );
  signal.addEventListener('abort', () => {
    cancelAnimationFrame(raf);
    clearTimeout(resting);
    clearTimeout(later);
    clearInterval(beckon);
    hand.stop();
    stage.replaceChildren();
    copy.style.opacity = copy.style.visibility = '';
    root.classList.remove('hero-on', 'hero-night', 'hero-flat');
  });

  size();
  frame(performance.now());
  return at;
}
