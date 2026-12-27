import { useEffect, useRef } from "react";

/** A section whose 3D is built while the reader is still above it, or at once if they are quicker. It becomes is-ready once there is a picture,
    and is-plain, a simple list, if there can be none. With reduced motion nothing is loaded.
    build: gives a truthy value when the 3D stands. Keep it outside the component. */
export function useStage(build: (el: HTMLElement, signal: AbortSignal, plain: () => void) => Promise<unknown>) {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = root.current!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const page = new AbortController();
    const plain = () => { page.abort(); el.classList.add("is-plain"); };
    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      near.disconnect();
      build(el, page.signal, plain)
        .then((stands) => {
          if (page.signal.aborted) return;
          if (stands) el.classList.add("is-ready");
          else plain();
        })
        .catch((error) => { if (page.signal.aborted) return; console.error(error); plain(); });
    };
    const near = new IntersectionObserver((all) => { if (all.some((e) => e.isIntersecting)) start(); }, { rootMargin: "100% 0px" });
    near.observe(el);
    const early = setTimeout(start, 3500);
    return () => { page.abort(); clearTimeout(early); near.disconnect(); };
  }, [build]);
  return root;
}
