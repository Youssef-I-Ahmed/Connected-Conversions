"use client";
import { useEffect } from "react";
import { motion } from "@/lib/motion-config";

/** The effect that comes with the Figma: blocks that rise in. */
export function Effects() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const seen = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      seen.unobserve(e.target);
      e.target.classList.add("is-in");
    }), { threshold: 0.15 });
    if (motion.appear) document.querySelectorAll("[data-appear]").forEach((el) => seen.observe(el));
    return () => seen.disconnect();
  }, []);
  return null;
}
