import type Lenis from 'lenis';
import { motion } from '../motion-config';

/* One scroll, one move: a turn of the wheel, a key or a swipe carries the page
   straight to the next thing and stops exactly on it.
   Every story says where its things are: add(() => [y, …]) or [{ y, t }], t = seconds.
   slow: a scene to be watched on the way, so it unrolls evenly instead of rushing off.
   swipe: its seconds when a finger starts it; a little more than t if left out.
   oneByOne(moving): for a page where nothing may be passed over. However hard the scroll is, it goes to the next stop, and until
   moving() is over a scroll the same way does nothing; one turn of the wheel counts once, for as long as it goes on.
   Everything stops with the signal, when the page is left. */
type Stop = {y: number; t?: number; slow?: boolean; swipe?: number};

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/* Where an element sits in the page, whatever an animation is doing to it. */
export function pageTop(el: HTMLElement) {
  let y = 0;
  for (let n: HTMLElement | null = el; n; n = n.offsetParent as HTMLElement | null) y += n.offsetTop;
  return y;
}

/* Stops for blocks that simply follow each other: as many whole rows as fit, centred. */
export function paginate(els: HTMLElement[], sheet: HTMLElement) {
  const H = innerHeight,
    rows: number[][] = [],
    end = pageTop(sheet) + sheet.offsetHeight;
  els
    .filter((e) => e.offsetHeight)
    .map((e) => {
      const t = pageTop(e);
      return [t, t + e.offsetHeight];
    })
    .sort((a, b) => a[0] - b[0])
    .forEach((b) => {
      const l = rows.at(-1);
      if (l && b[0] < l[1] - 4) l[1] = Math.max(l[1], b[1]);
      else rows.push(b);
    });
  const out: number[] = [],
    n = rows.length;
  let i = 0;
  if (n && rows[0][0] < H * 0.6) while (i < n && rows[i][1] <= H - 6) i++; // already on the opening screen
  while (i < n) {
    const a = rows[i][0];
    let j = i;
    while (j + 1 < n && rows[j + 1][1] - a <= H - 28) j++;
    const b = rows[j][1];
    if (b - a > H - 20) {
      for (let y = a - 16; y < b - H + 16 - 40; y += H * 0.82) out.push(y);
      out.push(b - H + 16);
    } else out.push(Math.min(a - (H - (b - a)) / 2, Math.max(b - H + 8, end - H)));
    i = j + 1;
  }
  return out;
}

export function createStops(lenis: Lenis, sheet: HTMLElement, signal: AbortSignal) {
  const root = document.documentElement;
  const sources: (() => (number | Stop)[])[] = [];
  let aim: number | null = null,
    trip = 0,
    kept: number | null = null,
    sized = 0,
    dragging = false,
    index = -1;
  const max = () => root.scrollHeight - innerHeight;
  const shut = () => !!document.querySelector('.header[data-menu]');
  const typing = () => /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '');

  function list(): Stop[] {
    const m = max();
    const all: Stop[] = [{y: 0}, ...sources.flatMap((f) => f()).map((s) => (typeof s === 'number' ? {y: s} : s)), {y: m}];
    all.push({y: pageTop(sheet) + sheet.offsetHeight}); // only matters when the footer is taller than the screen
    all.forEach((s) => {
      s.y = Math.round(clamp(s.y, 0, m));
    });
    all.sort((a, b) => a.y - b.y);
    // two that nearly touch are one; the ends of the page always stay
    return all.reduce<Stop[]>((r, s) => {
      const l = r.at(-1);
      if (!l || s.y - l.y > 48) r.push(s);
      else if (s.y === m && l.y > 0) l.y = m;
      return r;
    }, []);
  }

  // away at once, then a soft landing. unroll, for a scene: it sets off gently, so that its beginning is seen too
  const glide = (t: number) => 1 - (1 - t ** 1.2) ** 3;
  const unroll = (t: number) => 1 - (1 - t ** 1.7) ** 1.9;
  // for a finger: one even pace from rest to rest, whatever the swipe was
  const SOFT = 0.22;
  const even = (t: number): number => (t > 0.5 ? 1 - even(1 - t) : t < SOFT ? (t * t) / (2 * SOFT) / (1 - SOFT) : (t - SOFT / 2) / (1 - SOFT));
  let ends = 0,
    left = 0, // when the last move began, and which way it went
    heading = 0,
    moving: (() => boolean) | null = null;
  const held = (dir: number) => !!moving && dir === heading && performance.now() - left < 3600 && (aim !== null || moving());
  // the footer is for whoever has finished the page: not while the last scene still plays, nor in the moment after it
  const early = (y: number) => {
    const now = performance.now();
    if (!motion.footerWaits || y <= pageTop(sheet) + sheet.offsetHeight - innerHeight + 24 || y <= scrollY) return false;
    return now < ends + motion.footerWaits * 1000 || (!!moving && now - left < 8000 && moving());
  };
  function go(y: number, seconds?: number, slow?: boolean, easing = slow ? unroll : glide) {
    y = Math.round(clamp(y, 0, max()));
    const far = Math.abs(y - scrollY) / innerHeight,
      id = ++trip;
    left = performance.now();
    heading = Math.sign(y - scrollY);
    aim = y;
    kept = y;
    note();
    if (Math.abs(y - scrollY) < 1) {
      aim = null;
      return;
    }
    const duration = (seconds && seconds / motion.scrollPace) || clamp(0.56 + 0.14 * far, 0.56, 1.3),
      done = () => {
        if (id === trip) aim = null;
      };
    ends = performance.now() + duration * 1000;
    lenis.scrollTo(y, {duration, easing, force: true, onComplete: done});
    setTimeout(done, duration * 1000 + 400);
  }
  const next = (dir: number, from: number) => {
    const all = list();
    return dir > 0 ? all.find((s) => s.y > from + 6) : all.findLast((s) => s.y < from - 6);
  };
  function step(dir: number) {
    if (held(dir)) return;
    const from = aim ?? scrollY,
      to = next(dir, from);
    if (!to || early(to.y)) return;
    const all = list(),
      leg = dir > 0 ? to : all[all.findIndex((s) => s.y === to.y) + 1]; // the same passage takes as long both ways
    go(to.y, leg?.t, leg?.slow);
  }

  /* The seconds that the scenes on the way from a to b take, each for as much of it as is left. 0: no scene there. */
  function playing(a: number, b: number) {
    const all = list(),
      [low, high] = [Math.min(a, b), Math.max(a, b)];
    return all.reduce((sum, s, i) => {
      const top = all[i - 1]?.y ?? 0,
        shared = Math.min(high, s.y) - Math.max(low, top);
      return s.slow && s.t && shared > 8 ? sum + ((s.swipe ?? s.t * 1.2) * shared) / (s.y - top) : sum;
    }, 0);
  }

  /* ---------- Wheel and trackpad ----------
     A trackpad keeps sending after the fingers have left: only a fresh push counts.
     A wheel's notch is told by its own count (120 each), never by its pixels: those shrink
     with the display scale (100 becomes 57 at 175%). One turn of the hand is one move,
     and a wheel turned on and on takes the next one as the last lands. */
  let last = 0,
    way = 0,
    size = 0,
    pushed = -1e4,
    sum = 0,
    low = 0,
    spent = false;
  addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      const box = (e.target as Element).closest?.('textarea'),
        dir = Math.sign(e.deltaY);
      if (box && (dir > 0 ? box.scrollTop + box.clientHeight < box.scrollHeight - 1 : box.scrollTop > 0)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (shut() || !dir) return;
      const turn = (e as WheelEvent & {wheelDeltaY?: number}).wheelDeltaY,
        now = performance.now(),
        a = Math.abs(e.deltaY) * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1),
        since = now - pushed;
      const notch = (!!turn && turn % 120 === 0 && a >= 20) || (a >= 80 && Math.abs(a - size) < 1),
        turned = dir !== way,
        paused = now - last > 170,
        ready = (since > 440 && now > ends - 100) || since > 700;
      if (turned || (paused && (!notch || ready))) {
        sum = 0;
        size = 0;
        low = 0;
        spent = false;
      }
      // the push dies away to its lowest; rising well clear of that is a new one
      if (spent && (notch ? ready && !moving : since > 280 && low && a > low * 1.7 + 8)) {
        spent = false;
        sum = 0;
        low = 0;
      }
      last = now;
      way = dir;
      size = notch || !size ? a : size * 0.7 + a * 0.3;
      sum += a;
      if (since > 200) low = low ? Math.min(low, size) : size;
      if (!spent && sum >= 10) {
        spent = true;
        pushed = now;
        low = 0;
        step(dir);
      }
    },
    {passive: false, capture: true, signal},
  );

  /* ---------- Keys ---------- */
  addEventListener(
    'keydown',
    (e) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || shut() || typing()) return;
      const space = e.key === ' ' && !(e.target as Element).closest?.('button, a, [role="tab"], summary');
      const dir =
        e.key === 'ArrowDown' || e.key === 'PageDown' || (space && !e.shiftKey)
          ? 1
          : e.key === 'ArrowUp' || e.key === 'PageUp' || space
            ? -1
            : 0;
      if (!dir && e.key !== 'Home' && e.key !== 'End') return;
      e.preventDefault();
      if (e.key === 'Home') go(0);
      else if (e.key === 'End') go(max());
      else if (!e.repeat || (!moving && performance.now() - pushed > 400)) {
        pushed = performance.now();
        step(dir);
      }
    },
    {signal},
  );

  /* ---------- Finger ----------
     The page follows the finger, and letting go finishes the move. A scene does not: a quick swipe would
     rush through it, so the swipe only starts it and it plays at its own pace. */
  let drag: {
    x: number;
    y: number;
    from: number;
    at: number;
    way: number;
    trail: number[][];
    up: number;
    down: number;
    moved: number;
    played: boolean; // the swipe has started a scene
  } | null = null;
  addEventListener(
    'touchstart',
    (e) => {
      drag = null;
      if (e.touches.length > 1 || shut() || typing() || (window.visualViewport?.scale || 1) > 1.05) return;
      const t = e.touches[0],
        from = aim ?? scrollY;
      drag = {x: t.clientX, y: t.clientY, from, at: scrollY, way: 0, trail: [], up: from, down: from, moved: 0, played: false};
    },
    {passive: true, capture: true, signal},
  );
  addEventListener(
    'touchmove',
    (e) => {
      if (!drag) return;
      if (e.touches.length > 1) {
        drag = null;
        dragging = false;
        return;
      }
      const t = e.touches[0],
        dx = t.clientX - drag.x,
        dy = drag.y - t.clientY;
      if (!drag.way) {
        if (Math.abs(dx) > Math.abs(dy) || (dy < 0 && drag.from < 2)) {
          drag = null;
          return;
        } // sideways, or pulling the page down to refresh it
        drag.way = 1;
        if (held(Math.sign(dy))) {
          drag.played = true;
          if (e.cancelable) e.preventDefault();
          return;
        }
        drag.up = next(-1, drag.from)?.y ?? drag.from;
        drag.down = next(1, drag.from)?.y ?? drag.from;
        if (dy > 0 && early(drag.down)) {
          drag.played = true;
          if (e.cancelable) e.preventDefault();
          return;
        }
        trip++;
        aim = null;
        dragging = true;
      }
      if (e.cancelable) e.preventDefault();
      if (drag.played) return;
      const to = dy > 0 ? drag.down : drag.up,
        seconds = playing(drag.at, to);
      if (seconds) {
        if (Math.abs(dy) < 14) return;
        drag.played = true;
        dragging = false;
        go(to, Math.max(0.8, seconds), true, even);
        return;
      }
      drag.trail.push([performance.now(), t.clientY]);
      if (drag.trail.length > 6) drag.trail.shift();
      const room = dy > 0 ? drag.down - drag.at : drag.at - drag.up,
        gear = Math.max(1, room / (innerHeight * 0.85));
      drag.moved = dy;
      lenis.scrollTo(clamp(drag.at + dy * gear, Math.min(drag.at, drag.up), Math.max(drag.at, drag.down)), {
        immediate: true,
        force: true,
      });
    },
    {passive: false, capture: true, signal},
  );
  const release = () => {
    const d = drag;
    drag = null;
    dragging = false;
    if (!d?.way || d.played) return;
    const now = performance.now(),
      t = d.trail.filter((p) => now - p[0] < 110),
      a = t[0],
      b = t.at(-1),
      speed = a && b && b[0] > a[0] ? (a[1] - b[1]) / (b[0] - a[0]) : 0;
    const dir = Math.abs(speed) > 0.2 ? Math.sign(speed) : Math.abs(d.moved) > innerHeight * 0.13 ? Math.sign(d.moved) : 0;
    const back = dir && Math.sign(d.moved) !== dir; // swiped one way, then flicked back
    go(!dir || back ? d.from : dir > 0 ? d.down : d.up);
  };
  addEventListener('touchend', release, {passive: true, capture: true, signal});
  addEventListener('touchcancel', release, {passive: true, capture: true, signal});

  /* ---------- Still exactly on it after the window changes size ---------- */
  let wait: ReturnType<typeof setTimeout>;
  addEventListener(
    'scroll',
    () => {
      if (aim === null && !dragging && performance.now() - sized > 900 && kept !== null && Math.abs(scrollY - kept) > 4)
        kept = null;
    },
    {passive: true, signal},
  );
  const note = () => {
    index = kept === null ? -1 : list().findIndex((s) => Math.abs(s.y - kept!) < 5);
  };
  addEventListener(
    'resize',
    () => {
      sized = performance.now();
      clearTimeout(wait);
      if (typing()) return;
      wait = setTimeout(() => {
        const s = index >= 0 && list()[index];
        if (s && !dragging) {
          kept = s.y;
          lenis.scrollTo(s.y, {immediate: true, force: true});
        }
      }, 420);
    },
    {signal},
  );
  const check = setInterval(() => {
    if (performance.now() - sized > 1200 && aim === null && !dragging) note();
  }, 700);

  signal.addEventListener('abort', () => {
    clearInterval(check);
    clearTimeout(wait);
  });

  return {add: (f: () => (number | Stop)[]) => sources.push(f), go, oneByOne: (f: () => boolean) => { moving = f; }};
}
