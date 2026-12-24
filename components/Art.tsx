import type { Art as Shape } from "@/lib/art";

/** A piece of artwork from the Figma file. Colours come from CSS: .a0, .a1, .a2 in drawing order. */
export function Art({ art, className }: { art: Shape; className?: string }) {
  return (
    <svg className={className} viewBox={`0 0 ${art.size[0]} ${art.size[1]}`} aria-hidden="true">
      {art.shapes.map((s, i) => <path key={i} className={`a${i}`} transform={`translate(${s.x} ${s.y})`} d={s.d} />)}
    </svg>
  );
}
