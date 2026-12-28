/* Moves the four fingers of components/Fingers.tsx. Only transforms, run by the browser itself: they stay smooth while the 3D of
   the next page is being built behind them. On <html>: fingers-load is the preloader, fingers-held a screen that starts covered
   (both are set before the first paint, in components/Shell.tsx), fingers-move the way from page to page. */

// from page to page, all of it: 2.26 s when the next page is ready in time
const PAPER = { duration: 340, easing: 'cubic-bezier(.33,1,.68,1)', fill: 'both' } as const, // the paper is there before the finger
  IN = { duration: 673, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'both' } as const,
  OUT = { duration: 684, easing: 'cubic-bezier(.32,0,.67,0)', fill: 'both' } as const,
  LATE = 92, // the finger after its paper
  GAP = 94, GAP_OUT = 84, // from one finger to the next
  READ = 276, // with all of them in
  LONGEST = 8000; // the preloader never stands in the way for longer

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

/** The first picture of the page stands: its 3D, or the plain page if there is none. */
export function isReady() {
  const first = document.querySelector('main > section');
  return !document.documentElement.classList.contains('hero-wait') && (!first?.querySelector('canvas') || first.matches('.is-ready, .is-plain'));
}

/** Waits for ok, but never longer than most. */
async function until(ok: () => boolean, most: number, signal: AbortSignal) {
  const end = performance.now() + most;
  while (!ok() && performance.now() < end && !signal.aborted) await wait(50);
}

export function sweep(root: HTMLElement, signal: AbortSignal) {
  const html = document.documentElement,
    papers = [...root.querySelectorAll<HTMLElement>('.fingers-paper')],
    fingers = [...root.querySelectorAll<HTMLElement>('.fingers-one')];
  let held: AbortController | null = null, // while they are on the screen
    running: Animation[] = [];

  /** One finger, or its paper, from one side to another. It leans (--lean in app/fingers.css); what is on it stands still and straight:
      it goes back as far as the finger goes on. */
  const slide = (finger: HTMLElement, from: number, to: number, how: KeyframeAnimationOptions) => {
    const on = (x: number) => `translateX(${x}%) skewX(calc(-1 * var(--lean)))`,
      back = (x: number) => `skewX(var(--lean)) translateX(${-x}%)`,
      both = [finger.animate([{ transform: on(from) }, { transform: on(to) }], how),
        finger.firstElementChild!.animate([{ transform: back(from) }, { transform: back(to) }], how)];
    running.push(...both);
    return both[0].finished.then(() => {}, () => {});
  };
  const clear = () => {
    html.classList.remove('fingers-load', 'fingers-held', 'fingers-move');
    running.forEach((a) => a.cancel());
    running = [];
    held?.abort();
    held = null;
  };
  /** The bars and the line between them on whole pixels of this screen: the line is as thick all the way. */
  const fit = () => {
    const whole = (size: number) => Math.round(size * devicePixelRatio) / devicePixelRatio,
      bar = Math.ceil((root.offsetHeight / 4) * devicePixelRatio) / devicePixelRatio;
    if (!bar) return;
    root.style.setProperty('--h', `${bar}px`);
    root.style.setProperty('--line', `${2 * whole((bar * 0.017) / 2)}px`);
  };
  /** Nothing scrolls or opens behind them. */
  const hold = () => {
    if (held) return;
    held = new AbortController();
    const stop = (e: Event) => {
      if (e.cancelable) e.preventDefault();
      e.stopImmediatePropagation();
    };
    ['wheel', 'touchstart', 'touchmove', 'keydown'].forEach((name) => addEventListener(name, stop, { capture: true, passive: false, signal: held!.signal }));
  };
  const leave = async () => {
    const far = Math.max(101, (100 * (innerWidth + innerHeight * 0.85)) / fingers[0].offsetWidth); // well past the edge: still speeding up there
    const gone = [papers, fingers].flatMap((all) => all.map((f, i) => slide(f, 0, far, { ...OUT, delay: i * GAP_OUT })));
    html.classList.add('fingers-move');
    html.classList.remove('fingers-held');
    await Promise.all(gone);
    if (!signal.aborted) clear();
  };

  signal.addEventListener('abort', clear);

  return {
    busy: () => !!held,
    clear,
    /** The preloader: a finger for the script that runs now, for the letters, for the pictures, and for the 3D. */
    async load() {
      hold();
      fit();
      const start = performance.now(),
        left = () => LONGEST - (performance.now() - start);
      let fonts = false,
        again = false;
      document.fonts.ready.then(() => { fonts = true; });
      try {
        again = !!sessionStorage.getItem('fingers-seen'); // been here a moment ago: quicker
        sessionStorage.setItem('fingers-seen', '1');
      } catch { /* no storage: as on the first visit */ }
      let last: Promise<void> | undefined;
      for (const [i, done] of [() => true, () => fonts, () => document.readyState === 'complete', isReady].entries()) {
        await until(done, left(), signal);
        if (signal.aborted) return;
        last = slide(fingers[i], -101, 0, IN);
        if (i < 3) await wait(again ? 110 : 260);
      }
      await last;
      await wait(again ? 60 : 260); // the whole logo in white, for a moment
      if (!signal.aborted) await leave();
    },
    /** The fingers come in over the page. */
    close() {
      hold();
      html.classList.add('fingers-move');
      fit();
      return Promise.all([
        ...papers.map((f, i) => slide(f, -101, 0, { ...PAPER, delay: i * GAP })),
        ...fingers.map((f, i) => slide(f, -101, 0, { ...IN, delay: LATE + i * GAP })),
      ]);
    },
    /** They leave when the page behind them is ready. */
    async open(ready: () => boolean, most: number) {
      hold();
      fit();
      await wait(READ); // time to read the name
      await until(ready, most, signal);
      if (!signal.aborted) await leave();
    },
  };
}
