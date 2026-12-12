import { useState } from 'react';

export interface DiffusionChartProps {
  /** Hamming distance after each round (index = round). */
  readonly distances: readonly number[];
  readonly current: number;
  readonly maxBits?: number;
}

const W = 340;
const H = 150;
const PAD = { left: 30, right: 8, top: 10, bottom: 22 };
const LINE = '#20b2a0'; // validated against the dark panel surface

/** Line chart of how many state bits differ after each SHA-256 round. */
export function DiffusionChart({ distances, current, maxBits = 256 }: DiffusionChartProps) {
  const [hover, setHover] = useState<number | null>(null);
  const last = Math.max(distances.length - 1, 1);
  const x = (r: number) => PAD.left + (r / last) * (W - PAD.left - PAD.right);
  const y = (d: number) => PAD.top + (1 - d / maxBits) * (H - PAD.top - PAD.bottom);
  const path = distances
    .map((d, r) => `${r ? 'L' : 'M'}${x(r).toFixed(1)},${y(d).toFixed(1)}`)
    .join('');
  const shown = hover ?? current;
  const shownValue = distances[shown];

  function onMove(e: React.PointerEvent<SVGRectElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - box.left) / box.width;
    const plotRatio = (ratio * W - PAD.left) / (W - PAD.left - PAD.right);
    setHover(Math.round(Math.min(Math.max(plotRatio, 0), 1) * last));
  }

  return (
    <figure className="chart">
      <figcaption>Tapawutly bitler raund boýunça</figcaption>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label="Iki habaryň işçi ýagdaýlarynyň arasyndaky Hamming aralygy, 0-dan 64-nji raunda çenli"
      >
        {[0, 128, 256].map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} className="chart-grid" />
            <text x={PAD.left - 4} y={y(t) + 3} className="chart-tick" textAnchor="end">
              {t}
            </text>
          </g>
        ))}
        <text x={W - PAD.right} y={y(128) - 4} className="chart-tick" textAnchor="end">
          ideal: 50%
        </text>
        {[0, 16, 32, 48, 64].map((r) => (
          <text key={r} x={x(r)} y={H - 6} className="chart-tick" textAnchor="middle">
            {r}
          </text>
        ))}
        <path d={path} fill="none" stroke={LINE} strokeWidth={2} strokeLinejoin="round" />
        <line
          x1={x(shown)}
          x2={x(shown)}
          y1={PAD.top}
          y2={H - PAD.bottom}
          className="chart-cursor"
        />
        {shownValue !== undefined && (
          <circle
            cx={x(shown)}
            cy={y(shownValue)}
            r={4}
            fill={LINE}
            stroke="#121a33"
            strokeWidth={2}
          />
        )}
        <rect
          x={0}
          y={0}
          width={W}
          height={H}
          fill="transparent"
          onPointerMove={onMove}
          onPointerLeave={() => setHover(null)}
        />
      </svg>
      <p className="chart-readout" data-testid="chart-readout">
        Raund {shown}: <strong>{shownValue ?? '–'}</strong> / {maxBits} bit tapawutly
      </p>
      <details className="chart-table">
        <summary>Tablisa</summary>
        <table>
          <thead>
            <tr>
              <th>Raund</th>
              <th>Tapawutly bitler</th>
            </tr>
          </thead>
          <tbody>
            {distances.map((d, r) => (
              <tr key={r}>
                <td>{r}</td>
                <td>{d}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
