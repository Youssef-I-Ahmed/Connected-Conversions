// Finger Slices: the big footer word is cut along the slant of the fingers in the emblem. Near the mouse the slices slide
// along that slant in turns, in the emblem's second tone, and close again behind it. Touch screens have no hover, so the
// effect sweeps across by itself for 3 of every 8 seconds, then the company names light up one after the other.
const SLANT = 45 / 72; // how far a finger leans to the right for each unit down, from the hand's own outline
const CYCLE = 8, SWEEP = 3, NAME = 0.45; // seconds
const clamp = (x: number) => Math.min(1, Math.max(0, x));

export function fingerSlices(footer: HTMLElement) {
  const box = footer.querySelector<HTMLElement>(".ft-word")!;
  const label = box.querySelector("p")!;
  const canvas = box.querySelector("canvas")!;
  const g = canvas.getContext("2d")!;
  const names = [...footer.querySelectorAll<HTMLElement>(".ft-companies a")];
  const touch = matchMedia("(hover: none)").matches;
  const mouse = { x: 0, on: false };
  let plain: HTMLCanvasElement | null = null, tinted: HTMLCanvasElement | null = null;
  let open: number[] = [];
  let D = 1, W = 0, H = 0, pad = 0, step = 0, raf = 0, last = 0, started = 0, visible = false, dead = false;

  const word = (color: string) => {
    const c = document.createElement("canvas");
    c.width = canvas.width;
    c.height = canvas.height;
    const k = c.getContext("2d")!, style = getComputedStyle(label), spacing = parseFloat(style.letterSpacing) || 0;
    k.scale(D, D);
    k.font = `800 ${style.fontSize} ${style.fontFamily}`;
    k.fillStyle = color;
    const base = pad + (H + k.measureText("H").actualBoundingBoxAscent) / 2;
    let x = pad;
    for (const ch of label.textContent!) { k.fillText(ch, x, base); x += k.measureText(ch).width + spacing; }
    return c;
  };

  const build = () => {
    const r = label.getBoundingClientRect(), b = box.getBoundingClientRect(), css = getComputedStyle(footer);
    if (!r.width) return;
    D = Math.min(2, devicePixelRatio || 1);
    W = r.width; H = r.height; pad = Math.ceil(H * 0.3);
    canvas.width = Math.ceil((W + pad * 2) * D);
    canvas.height = Math.ceil((H + pad * 2) * D);
    canvas.style.cssText = `left:${r.left - b.left - pad}px;top:${r.top - b.top - pad}px;width:${canvas.width / D}px;height:${canvas.height / D}px`;
    plain = word(css.getPropertyValue("--word"));
    tinted = word(css.getPropertyValue("--word-2"));
    step = H * 0.2;
    open = Array(Math.ceil((W + pad * 2 + (H + pad * 2) * SLANT) / step)).fill(0);
    box.classList.add("is-ready");
    kick();
  };

  const slice = (i: number, inset: number) => {
    const top = i * step - (H + pad * 2) * SLANT, lean = (H + pad * 2) * SLANT;
    g.beginPath();
    g.moveTo(top + inset, 0);
    g.lineTo(top + step - inset, 0);
    g.lineTo(top + step - inset + lean, H + pad * 2);
    g.lineTo(top + inset + lean, H + pad * 2);
    g.closePath();
  };

  const frame = (now: number) => {
    raf = 0;
    if (!plain || !tinted) return;
    const dt = Math.min(2, Math.max(0, (now - last) / 16.7));
    last = now;
    let { x, on } = mouse;
    if (touch) {
      const s = ((now - started) / 1000) % CYCLE;
      on = s < SWEEP;
      x = pad + W * ((s / SWEEP) * 1.2 - 0.1);
      const lit = on ? -1 : Math.floor((s - SWEEP) / NAME);
      names.forEach((el, i) => el.classList.toggle("is-lit", i === lit));
    }
    const mid = pad + H / 2, reach = Math.max(H * 1.3, 44);
    let moving = false;
    open = open.map((a, i) => {
      const at = (i + 0.5) * step - (H + pad * 2) * SLANT + mid * SLANT;
      const target = on ? clamp(1 - Math.abs(at - x) / reach) : 0;
      const next = a + (target - a) * Math.min(1, (target > a ? 0.2 : 0.07) * dt);
      if (next > 0.004) moving = true;
      return next > 0.004 ? next : 0;
    });
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, canvas.width, canvas.height);
    if (!moving) g.drawImage(plain, 0, 0);
    else {
      open.forEach((a, i) => {
        const slide = a * H * 0.17 * (i % 2 ? 1 : -1);
        g.save();
        g.setTransform(D, 0, 0, D, slide * SLANT * D, slide * D);
        slice(i, a ? a * step * 0.07 : -0.3); // the thin gaps between the fingers; at rest slices overlap so no seams show
        g.clip();
        g.setTransform(1, 0, 0, 1, slide * SLANT * D, slide * D);
        g.drawImage(plain!, 0, 0);
        if (a && i % 2) { g.globalAlpha = a; g.drawImage(tinted!, 0, 0); }
        g.restore();
      });
    }
    if (visible && (on || moving || touch)) kick();
  };
  function kick() { if (!raf && !dead) raf = requestAnimationFrame(frame); }

  const move = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    mouse.x = e.clientX - canvas.getBoundingClientRect().left;
    mouse.on = true;
    kick();
  };
  const leave = () => { mouse.on = false; kick(); };
  const io = new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !visible) started = performance.now();
    visible = e.isIntersecting;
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
    io.disconnect();
    ro.disconnect();
    box.removeEventListener("pointermove", move);
    box.removeEventListener("pointerleave", leave);
  };
}
