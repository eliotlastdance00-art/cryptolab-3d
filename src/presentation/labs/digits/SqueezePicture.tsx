const WIDTH = 400;
const CENTRE = { x: WIDTH / 2, y: 150 };
const R = 120;
/** With more sides all three outlines fall on the same pixels. */
const MAX_DRAWN = 96;

const polygon = (sides: number, r: number) =>
  Array.from({ length: sides }, (_, i) => {
    const a = (2 * Math.PI * (i + 0.5)) / sides;
    return `${CENTRE.x + r * Math.cos(a)},${CENTRE.y + r * Math.sin(a)}`;
  }).join(' ');

/** A circle between a polygon inside it and one around it. */
export function SqueezePicture({ sides }: { sides: bigint }) {
  const n = sides > BigInt(MAX_DRAWN) ? MAX_DRAWN : Number(sides);
  return (
    <svg className="case-picture" viewBox={`0 0 ${WIDTH} 300`} aria-hidden="true">
      <polygon points={polygon(n, R / Math.cos(Math.PI / n))} className="pic-outer" />
      <circle cx={CENTRE.x} cy={CENTRE.y} r={R} className="pic-area" />
      <polygon points={polygon(n, R)} className="pic-polygon" />
    </svg>
  );
}
