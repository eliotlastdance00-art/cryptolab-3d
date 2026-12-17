import type { Measurement } from '@application/index';

const path = (points: readonly (readonly [number, number])[]) =>
  points.map((p) => p.join(',')).join(' ');

const WIDTH = 400;
/** One centimetre on the drawing; 10 cm and its straightened edge must fit. */
const CM = 11.5;
const ROPE_Y = 190;

/** A shape to scale and, below, its edge straightened and cut into greatest widths. */
export function RopePicture({ shape, showRope }: { shape: Measurement; showRope: boolean }) {
  const at = ([x, y]: readonly [number, number]) => [WIDTH / 2 + x * CM, 80 + y * CM] as const;
  const [from, to] = [at(shape.widest.from), at(shape.widest.to)];
  const piece = shape.widest.length * CM;
  const rope = shape.perimeter * CM;
  const left = (WIDTH - rope) / 2;
  const pieces = Array.from({ length: Math.ceil(shape.ratio - 1e-9) }, (_, i) => i);
  return (
    <svg className="case-picture" viewBox={`0 0 ${WIDTH} 215`} aria-hidden="true">
      <polygon points={path(shape.points.map(at))} className="pic-area pic-edge" />
      <line x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} className="pic-span" />
      {showRope &&
        pieces.map((i) => (
          <line
            key={i}
            x1={left + i * piece}
            x2={left + Math.min((i + 1) * piece, rope)}
            y1={ROPE_Y}
            y2={ROPE_Y}
            className={i % 2 === 0 ? 'pic-rope' : 'pic-rope is-odd'}
          />
        ))}
    </svg>
  );
}

function CircleWithPolygon({ cx, r, sides }: { cx: number; r: number; sides: number }) {
  const corners = Array.from({ length: sides }, (_, i) => {
    const a = (2 * Math.PI * i) / sides - Math.PI / 2;
    return [cx + r * Math.cos(a), 130 + r * Math.sin(a)] as const;
  });
  return (
    <>
      <circle cx={cx} cy={130} r={r} className="pic-area" />
      <polygon points={path(corners)} className="pic-polygon" />
      {sides <= 48 &&
        corners.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={3} className="pic-dot" />)}
    </>
  );
}

/** A polygon inside a circle; `pair` adds the same drawing at half the size. */
export function PolygonPicture({ sides, pair = false }: { sides: number; pair?: boolean }) {
  return (
    <svg className="case-picture" viewBox={`0 0 ${WIDTH} 260`} aria-hidden="true">
      {pair ? (
        <>
          <CircleWithPolygon cx={75} r={55} sides={sides} />
          <CircleWithPolygon cx={265} r={110} sides={sides} />
        </>
      ) : (
        <CircleWithPolygon cx={WIDTH / 2} r={118} sides={sides} />
      )}
    </svg>
  );
}
