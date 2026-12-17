import type { Picture } from '@application/index';

/** Drawing area, in SVG units; it scales with the page. */
const SIZE = 400;
const PAD = 30;
const INNER = SIZE - 2 * PAD;

function Circle({ points }: { points: readonly (readonly [number, number])[] }) {
  const c = SIZE / 2;
  const r = INNER / 2;
  const at = points.map(([x, y]) => [c + r * x, c + r * y] as const);
  return (
    <>
      <circle cx={c} cy={c} r={r} className="pic-area" />
      {at.flatMap(([x1, y1], i) =>
        at
          .slice(i + 1)
          .map(([x2, y2], j) => (
            <line key={`${i}-${i + 1 + j}`} x1={x1} y1={y1} x2={x2} y2={y2} className="pic-line" />
          )),
      )}
      {at.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={6} className="pic-dot" />
      ))}
    </>
  );
}

/** To scale: a prime is one long thin row, a composite is a real rectangle. */
function Rectangle({ rows, columns }: { rows: bigint; columns: bigint }) {
  const height = Math.max(3, (INNER * Number(rows)) / Number(columns));
  const y = (SIZE - height) / 2;
  return (
    <>
      <rect x={PAD} y={y} width={INNER} height={height} className="pic-fill" />
      <text x={SIZE / 2} y={y - 10} textAnchor="middle" className="pic-label">
        {String(columns)}
      </text>
      <text x={PAD - 8} y={SIZE / 2 + 5} textAnchor="end" className="pic-label">
        {String(rows)}
      </text>
    </>
  );
}

const shorten = (n: bigint) => {
  const s = String(n);
  return s.length > 9 ? `${s.slice(0, 4)}…${s.slice(-4)}` : s;
};

function Between({ root, at }: { root: bigint; at: number }) {
  const y = SIZE / 2;
  const x = PAD + INNER * at;
  const exact = at === 0;
  return (
    <>
      <line x1={PAD} y1={y} x2={SIZE - PAD} y2={y} className="pic-line" />
      {[PAD, SIZE - PAD].map((tick) => (
        <line key={tick} x1={tick} y1={y - 16} x2={tick} y2={y + 16} className="pic-tick" />
      ))}
      <text x={PAD} y={y + 42} className="pic-label">
        {shorten(root)}²
      </text>
      <text x={SIZE - PAD} y={y + 42} textAnchor="end" className="pic-label">
        {shorten(root + 1n)}²
      </text>
      <circle cx={x} cy={y} r={9} className={exact ? 'pic-hit' : 'pic-dot'} />
      <text
        x={x}
        y={y - 28}
        textAnchor={at < 0.2 ? 'start' : at > 0.8 ? 'end' : 'middle'}
        className="pic-label"
      >
        991n² + 1
      </text>
    </>
  );
}

/** Each odd number is one L-shaped layer around the square before it. */
function Layers({ count }: { count: number }) {
  const cell = INNER / count;
  return Array.from({ length: count }, (_, i) => {
    const side = cell * (count - i);
    return (
      <rect
        key={i}
        x={PAD}
        y={SIZE - PAD - side}
        width={side}
        height={side}
        className={(count - i) % 2 === 0 ? 'pic-layer is-even' : 'pic-layer'}
      />
    );
  });
}

function Walk({ heights }: { heights: readonly number[] }) {
  const step = INNER / Math.max(1, heights.length - 1);
  const at = heights.map((h, i) => [PAD + i * step, SIZE - PAD - INNER * h] as const);
  const last = at.at(-1);
  return (
    <>
      <line x1={PAD} y1={SIZE - PAD} x2={SIZE - PAD} y2={SIZE - PAD} className="pic-tick" />
      <polyline points={at.map((p) => p.join(',')).join(' ')} className="pic-path" />
      {last && <circle cx={last[0]} cy={last[1]} r={6} className="pic-dot" />}
      <text x={SIZE - PAD} y={SIZE - 8} textAnchor="end" className="pic-label">
        1
      </text>
    </>
  );
}

function Shape({ picture }: { picture: Picture }) {
  switch (picture.kind) {
    case 'circle':
      return <Circle points={picture.points} />;
    case 'rectangle':
      return <Rectangle rows={picture.rows} columns={picture.columns} />;
    case 'between':
      return <Between root={picture.root} at={picture.at} />;
    case 'layers':
      return <Layers count={picture.count} />;
    case 'walk':
      return <Walk heights={picture.heights} />;
  }
}

/** One checked case, drawn. The caption next to it says the same in words. */
export function CasePicture({ picture }: { picture: Picture }) {
  // A number line is flat: no need for a square drawing area.
  const [top, height] = picture.kind === 'between' ? [130, 130] : [0, SIZE];
  return (
    <svg className="case-picture" viewBox={`0 ${top} ${SIZE} ${height}`} aria-hidden="true">
      <Shape picture={picture} />
    </svg>
  );
}
