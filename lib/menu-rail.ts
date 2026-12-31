/**
 * Phones: the drawing that runs beside the links in the small menu, as the waves do on Connected Flow.
 * Connected Conversions: the hand of the logo holds the arm at the page you are on. Hand = the shapes of the menu icon.
 * It comes in with the card, then plays one round every few seconds. With "reduce motion" on it stands still.
 */
type Attrs = Record<string, string | number>;
type Options = {
  card: HTMLElement; // what the links stand in
  isOpen: () => boolean;
  watch?: HTMLElement; // whose class says that it is open
  every: number; // seconds between two rounds
};
const W = 56; // the drawing's strip, at the side the words start from
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const out = (x: number) => 1 - (1 - clamp(x)) ** 3;
const rowY = (ys: number[], a: number) => { const i = clamp(Math.floor(a), 0, ys.length - 2); return ys[i] + (ys[i + 1] - ys[i]) * (a - i); };
const make = (parent: Element, tag: string, attrs: Attrs = {}) => {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const k in attrs) el.setAttribute(k, String(attrs[k]));
  parent.append(el);
  return el;
};
const set = (el: Element, attrs: Attrs) => { for (const k in attrs) { const v = attrs[k]; el.setAttribute(k, typeof v === 'number' ? v.toFixed(2) : v); } };

/** A soft band of light that can be moved up and down, used as a mask. */
let ids = 0;
function light(svg: Element, w: number, h: number, reach: number) {
  const id = 'menu-glow' + ids++, defs = make(svg, 'defs'), g = make(defs, 'linearGradient', { id: id + 'g', x1: 0, x2: 0, y1: 0, y2: 1 });
  [[0, 0], [0.5, 1], [1, 0]].forEach(([offset, o]) => make(g, 'stop', { offset, 'stop-color': '#fff', 'stop-opacity': o }));
  const mask = make(defs, 'mask', { id, maskUnits: 'userSpaceOnUse', x: 0, y: -h, width: w, height: h * 3 });
  const rect = make(mask, 'rect', { x: 0, width: w, height: reach * 2, fill: `url(#${id}g)` });
  return { url: `url(#${id})`, to: (y: number, o: number = 1) => set(rect, { y: y - reach, opacity: o }) };
}

/** Draws it in the card while the menu is open, and takes it away after. Returns what stops it. */
export function menuRail({ card, isOpen, watch = card, every }: Options) {
  const phone = matchMedia('(max-width: 767px)'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const links = () => [...card.querySelectorAll<HTMLElement>('a')];
  const current = () => { const i = links().findIndex((l) => l.hasAttribute('aria-current')); return i < 0 ? -9 : i; }; // no page of the menu: out of sight
  let svg: Element | null = null, raf = 0, gone = 0, shown = false;
  const clear = () => { cancelAnimationFrame(raf); clearTimeout(gone); svg?.remove(); svg = null; };
  const sync = () => {
    const open = isOpen() && phone.matches;
    if (open === shown) return;
    shown = open;
    if (!open) { gone = window.setTimeout(clear, 500); return; } // the card is still closing
    clear();
    const h = card.scrollHeight, ys = links().map((l) => l.offsetTop + l.offsetHeight / 2);
    svg = make(card, 'svg', { class: 'menu-rail', width: W, height: h, viewBox: `0 0 ${W} ${h}`, 'aria-hidden': 'true' });
    const frame = draw(svg, ys, W, h, every), start = performance.now();
    let at = current(), before = start;
    if (still) return frame(1, at);
    const tick = (now: number) => {
      const to = current(), dt = Math.max(0, now - before) / 1000;
      before = now;
      at = Math.abs(to - at) < 0.002 ? to : at + (to - at) * (1 - Math.exp(-dt * 9));
      frame(Math.max(0, now - start) / 1000, at);
      raf = requestAnimationFrame(tick);
    };
    frame(0, at);
    raf = requestAnimationFrame(tick);
  };
  card.dataset.rail = '';
  const eye = new MutationObserver(sync);
  eye.observe(watch, { attributes: true, attributeFilter: ['class'] });
  phone.addEventListener('change', sync);
  sync();
  return () => { eye.disconnect(); phone.removeEventListener('change', sync); clear(); delete card.dataset.rail; };
}

/** Builds the shapes once; the function it returns places them: t = seconds since the menu opened, a = the row of the current page. */
function draw(svg: Element, ys: number[], w: number, h: number, every: number) {
  // 0..1 while a round of len seconds plays, -1 while it rests
  const beat = (t: number, len: number) => { const u = t - 1.1, v = u % every; return u >= 0 && v < len ? v / len : -1; };
  const top = ys[0] - 14, bot = ys.at(-1)! + 14, ax = 31, aw = 11, scale = .25;
  const palm = make(svg, 'g');
  make(palm, 'path', { d: 'M-60 101.5L13 101Q22 100.5 28 92L58 49Q60 46 63 45.5L100 44.8L90 72L70 98L50 126L45 149.8L-60 150.5Z', fill: '#f6e9ea' });
  const arm = make(svg, 'rect', { x: ax - aw / 2, width: aw, rx: aw / 2, fill: '#b98089' });
  const run = light(svg, 56, bot + 40, 34), armLight = make(make(svg, 'g', { mask: run.url }), 'rect', { x: ax - aw / 2, width: aw, rx: aw / 2, y: top, height: bot - top, fill: '#ffe3e6' });
  const hand = make(svg, 'g'), D = ['M85 45.1L190 42.8L178 59.8Q174 65 167 65.2L85 67Z', 'M70 72.4L170.5 70.3L158.5 87.3Q154.5 92.5 147.5 92.7L70 95Z', 'M52 100.2L151 98.3L139 115.3Q135 120.5 128 120.7L52 122.6Z', 'M42 127.8L131 126L119 143Q115 148.2 108 148.4L42 149.9Z'];
  const fingers = D.map(d => make(hand, 'path', { d, fill: '#f6e9ea', stroke: '#360a10', 'stroke-width': 5, 'paint-order': 'stroke' }));
  const wrist = hand.appendChild(palm.lastElementChild!.cloneNode() as Element);      // over the roots of the fingers
  wrist.setAttribute('d', wrist.getAttribute('d')!.replace('L100 44.8L90 72L70 98L50 126', 'L93 45L84 72L66 98L48 126'));
  let last: number | null = null, moving = 0;
  return (t: number, a: number) => {
    const g = out(t / .7), y = rowY(ys, a); if (last !== null) moving += (clamp(Math.abs(a - last) * 14) - moving) * .25; last = a;
    set(arm, { y: top, height: Math.max(.1, (bot - top) * g) });
    const u = beat(t, 1.5), place = `translate(${(3 - (1 - out((t - .35) / .5)) * 50).toFixed(2)} ${(y - 96 * scale).toFixed(2)}) scale(${scale})`;
    palm.setAttribute('transform', place); hand.setAttribute('transform', place);
    fingers.forEach((f, i) => {
      const enter = out((t - .6 - i * .07) / .35), wave = u < 0 ? 0 : Math.sin(Math.PI * clamp((u * 1.5 - i * .1) / .6)) ** 2, loose = Math.max(1 - enter, wave, moving);
      f.setAttribute('transform', `translate(${(-64 * loose).toFixed(1)} 0)`);
    });
    const v = u < 0 ? -1 : clamp((u - .55) / .45); run.to(y + (y > (top + bot) / 2 ? -1 : 1) * v * (bot - top), v < 0 ? 0 : 1 - v * v * .4); armLight.setAttribute('opacity', v > 0 ? '.9' : '0');
  };
}
