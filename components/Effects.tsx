"use client";
import { useEffect } from "react";
import { motion } from "@/lib/motion-config";

/** The two effects that come with the Figma: titles that type themselves, and blocks that rise in. */
export function Effects() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timers: number[] = [];
    const undo: (() => void)[] = [];
    const seen = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      seen.unobserve(e.target);
      if (e.target.matches("[data-type]")) type(e.target as HTMLElement);
      else e.target.classList.add("is-in");
    }), { threshold: 0.15 });

    // Letters stay in the page the whole time (only hidden), so nothing moves and the text can still be read out.
    // Arabic letters join, so Arabic goes word by word.
    const type = (el: HTMLElement) => {
      const parts = [...el.querySelectorAll<HTMLElement>(".ch")];
      const pace = document.documentElement.lang === "ar" ? 180 : 50;
      parts.forEach((p, i) => timers.push(window.setTimeout(() => { p.classList.add("on"); }, 250 + i * pace)));
      timers.push(window.setTimeout(() => el.classList.add("typed"), 250 + parts.length * pace + 1600));
    };
    if (motion.typewriter) document.querySelectorAll<HTMLElement>("[data-type]").forEach((el) => {
      const before = el.innerHTML;
      el.setAttribute("aria-label", el.innerText.replace(/\s+/g, " ").trim());
      for (const line of el.querySelectorAll<HTMLElement>(".line")) {
        const text = line.textContent!;
        const pieces = document.documentElement.lang === "ar" ? text.split(/(?<= )/) : [...text];
        line.replaceChildren(...pieces.map((p) => Object.assign(document.createElement("span"), { className: "ch", textContent: p })));
      }
      el.classList.add("typing");
      undo.push(() => { el.innerHTML = before; el.classList.remove("typing", "typed"); el.removeAttribute("aria-label"); });
      seen.observe(el);
    });
    if (motion.appear) document.querySelectorAll("[data-appear]").forEach((el) => seen.observe(el));
    return () => { timers.forEach(clearTimeout); seen.disconnect(); undo.forEach((f) => f()); };
  }, []);
  return null;
}
