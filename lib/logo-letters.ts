// The big footer word: the letter under the mouse is dressed as the logo. The dark of the ring comes round it from the right,
// the pale hand from the lower left, and then its four fingers close. The other letters stay as they are.
// Touch screens have no hover, so every 8 seconds the effect crosses the word by itself, then the company names light up one after the other.
const CYCLE = 8, SWEEP = 4.4, NAME = 0.45; // seconds
const DARK = "#491017", HAND = "#dba0a5", SLANT = -0.62; // the hand leans as in the logo
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

type Letter = { ch: string; x: number; w: number; on: number };

export function logoLetters(footer: HTMLElement) {
  const box = footer.querySelector<HTMLElement>(".ft-word")!;
  const label = box.querySelector("p")!;
  const canvas = box.querySelector("canvas")!;
  const g = canvas.getContext("2d")!;
  const one = document.createElement("canvas"); // the letter being dressed
  const o = one.getContext("2d")!;
  const names = [...footer.querySelectorAll<HTMLElement>(".ft-companies a")];
  const touch = matchMedia("(hover: none)").matches;
  const grow = touch ? 0.05 : 0.34; // on a phone a few letters change together, and must not cover each other
  const mouse = { x: 0, on: false };
  let letters: Letter[] = [];
  let D = 1, W = 0, S = 0, cap = 0, pad = 0, base = 0, font = "", rest = "", raf = 0, wait = 0, last = 0, started = 0, visible = false, dead = false;

  const build = () => {
    const r = label.getBoundingClientRect(), b = box.getBoundingClientRect(), css = getComputedStyle(label);
    if (!r.width) return;
    D = Math.min(2, devicePixelRatio || 1);
    W = r.width;
    S = parseFloat(css.fontSize);
    pad = Math.ceil(S * 0.3);
    canvas.width = Math.ceil((W + pad * 2) * D);
    canvas.height = Math.ceil((r.height + pad * 2) * D);
    canvas.style.cssText = `left:${r.left - b.left - pad}px;top:${r.top - b.top - pad}px;width:${canvas.width / D}px;height:${canvas.height / D}px`;
    one.width = one.height = Math.ceil(S * 1.9 * D);
    font = `800 ${css.fontSize} ${css.fontFamily}`;
    rest = getComputedStyle(footer).getPropertyValue("--word").trim();
    g.font = font;
    cap = g.measureText("H").actualBoundingBoxAscent;
    base = pad + (r.height + cap) / 2;
    const spacing = parseFloat(css.letterSpacing) || 0;
    let x = pad;
    letters = [...label.textContent!].map((ch, i) => {
      const w = g.measureText(ch).width, letter = { ch, x, w, on: letters[i]?.on ?? 0 };
      x += w + spacing;
      return letter;
    });
    draw();
    box.classList.add("is-ready");
    kick();
  };

  /** The letter in the middle of its own canvas, as far dressed as on says. */
  const dress = ({ ch, w, on }: Letter) => {
    const dark = smooth(0, 0.55, on), hand = smooth(0.25, 0.75, on), grown = (1 + grow * smooth(0, 0.8, on)) * D;
    o.setTransform(1, 0, 0, 1, 0, 0);
    o.globalCompositeOperation = "source-over";
    o.clearRect(0, 0, one.width, one.height);
    o.setTransform(grown, 0, 0, grown, one.width / 2, one.height / 2);
    o.font = font;
    o.fillStyle = rest;
    o.fillText(ch, -w / 2, cap / 2);
    o.globalCompositeOperation = "source-atop"; // from here on only inside the letter
    o.fillStyle = DARK;
    const all = w + S * 0.2;
    o.fillRect(all / 2 - all * dark, -cap, all * dark, cap * 2);
    o.translate(-w / 2, cap / 2);
    o.rotate(SLANT);
    const size = cap * 0.74, top = cap * -0.2, finger = size * 0.235;
    o.fillStyle = HAND;
    o.fillRect(S * (hand - 2.2), top - size / 2, S * 1.2 + w * 0.66, size * 3);
    o.fillStyle = DARK;
    for (let i = 0; i < 4; i++) {
      const shut = smooth(0.5 + i * 0.07, 0.8 + i * 0.06, on);
      o.beginPath();
      o.roundRect(w * (0.66 - 0.34 * shut) + (1 - shut) * S * 1.5, top - size * 0.42 + i * finger * 1.28, S * 1.4, finger, finger * 0.45);
      o.fill();
    }
  };

  const draw = () => {
    g.setTransform(D, 0, 0, D, 0, 0);
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.font = font;
    g.fillStyle = rest;
    letters.forEach((l) => { if (!l.on) g.fillText(l.ch, l.x, base); });
    // the one that is furthest on lies on top
    letters.filter((l) => l.on).sort((a, b) => a.on - b.on).forEach((l) => {
      dress(l);
      g.save();
      g.shadowColor = `rgb(73 16 23 / ${(touch ? 0.12 : 0.3) * l.on})`;
      g.shadowBlur = S * 0.14 * D;
      g.shadowOffsetY = S * 0.07 * D;
      const side = one.width / D;
      g.drawImage(one, l.x + l.w / 2 - side / 2, base - cap / 2 - side / 2, side, side);
      g.restore();
    });
  };

  const frame = (now: number) => {
    raf = 0;
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    let on = mouse.on, x = mouse.x, reach = 0, idle = 0;
    if (touch) {
      const s = ((now - started) / 1000) % CYCLE, lit = Math.floor((s - SWEEP) / NAME);
      on = s < SWEEP;
      x = pad + W * ((s / SWEEP) * 1.3 - 0.15);
      reach = W * 0.1; // a few letters at a time, so that each has long enough to be read
      names.forEach((el, i) => el.classList.toggle("is-lit", !on && i === lit));
      idle = on ? 0 : Math.max(16, (lit < names.length ? SWEEP + (lit + 1) * NAME - s : CYCLE - s) * 1000);
    }
    let moving = false;
    letters.forEach((l) => {
      const here = on && l.ch !== " " && x >= l.x - reach && x < l.x + l.w + reach, was = l.on;
      l.on += ((here ? 1 : 0) - l.on) * (1 - Math.exp(-dt * (touch ? 6.5 : 4.8)));
      if (here ? l.on > 0.995 : l.on < 0.03) l.on = here ? 1 : 0;
      if (l.on !== was) moving = true;
    });
    if (moving) draw();
    if (!visible) return;
    if (moving || (touch && on)) kick();
    else if (touch) wait = window.setTimeout(kick, idle);
  };
  function kick() {
    clearTimeout(wait);
    if (raf || dead) return;
    raf = requestAnimationFrame(frame);
  }

  const move = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    mouse.x = e.clientX - canvas.getBoundingClientRect().left;
    mouse.on = true;
    kick();
  };
  const leave = () => { mouse.on = false; kick(); };
  const io = new IntersectionObserver((all) => {
    const now = all.at(-1)!.isIntersecting;
    if (now && !visible) started = performance.now();
    visible = now;
    if (visible) kick();
  });
  const ro = new ResizeObserver(build);
  document.fonts.load(`800 40px ${getComputedStyle(label).fontFamily}`, "CONVERSIONS").catch(() => {}).then(() => {
    if (dead) return;
    ro.observe(label);
    io.observe(box);
  });
  box.addEventListener("pointermove", move);
  box.addEventListener("pointerleave", leave);
  return () => {
    dead = true;
    cancelAnimationFrame(raf);
    clearTimeout(wait);
    io.disconnect();
    ro.disconnect();
    box.removeEventListener("pointermove", move);
    box.removeEventListener("pointerleave", leave);
  };
}
