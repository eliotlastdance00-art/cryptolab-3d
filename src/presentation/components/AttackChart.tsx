import { useState } from 'react';
import type { CurvePoint } from '@application/index';
import { formatProbability } from './formatProbability';

export interface AttackChartProps {
  readonly curve: readonly CurvePoint[];
  /** Highlighted confirmation count. */
  readonly z: number;
  /** Risk threshold drawn as a reference line. */
  readonly risk: number;
}

const W = 340;
const H = 190;
const PAD = { left: 40, right: 10, top: 12, bottom: 26 };
// Same validated pair as the PoW histogram (dataviz validator: CVD ΔE ≥ 14, contrast ≥ 3:1).
const EXACT = '#20b2a0';
const NAKAMOTO = '#d9822b';
const MIN_DECADE = -12;
const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const decadeLabel = (d: number) =>
  d === 0 ? '1' : `10⁻${String(-d).replace(/\d/g, (c) => SUPERSCRIPT[Number(c)] ?? c)}`;

/** Attack probability against confirmations on a log scale: exact vs Nakamoto. */
export function AttackChart({ curve, z, risk }: AttackChartProps) {
  const [hover, setHover] = useState<number | null>(null);
  const positive = curve.flatMap((c) => [c.exact, c.nakamoto]).filter((v) => v > 0);
  const lowest = Math.max(MIN_DECADE, Math.floor(Math.log10(Math.min(risk, ...positive))));
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const maxZ = Math.max(1, curve.length - 1);
  const x = (i: number) => PAD.left + (i / maxZ) * plotW;
  const y = (v: number) => {
    const d = v > 0 ? Math.max(lowest, Math.log10(v)) : lowest;
    return PAD.top + (d / lowest) * plotH;
  };
  const path = (pick: (c: CurvePoint) => number) =>
    curve.map((c, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(pick(c)).toFixed(1)}`).join('');
  const step = Math.max(1, Math.ceil(-lowest / 4));
  const decades = Array.from({ length: Math.floor(-lowest / step) + 1 }, (_, i) => -i * step);
  const shown = hover ?? z;
  const point = curve[shown];
  const columnW = plotW / maxZ;

  return (
    <figure className="chart">
      <figcaption>Hüjümiň üstünlik ähtimallygy (log şkala)</figcaption>
      <div className="chart-legend">
        <span>
          <i className="line" style={{ background: EXACT }} /> takyk
        </span>
        <span>
          <i className="line dashed" style={{ borderColor: NAKAMOTO }} /> Nakamoto (Puasson)
        </span>
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label="Tassyklama sanyna görä hüjüm ähtimallygy"
      >
        {decades.map((d) => (
          <g key={d}>
            <line
              x1={PAD.left}
              x2={W - PAD.right}
              y1={y(10 ** d)}
              y2={y(10 ** d)}
              className="chart-grid"
            />
            <text x={PAD.left - 4} y={y(10 ** d) + 3} className="chart-tick" textAnchor="end">
              {decadeLabel(d)}
            </text>
          </g>
        ))}
        <line
          x1={PAD.left}
          x2={W - PAD.right}
          y1={y(risk)}
          y2={y(risk)}
          stroke="#94a3b8"
          strokeDasharray="2 3"
        />
        <text x={PAD.left + 4} y={y(risk) - 3} className="chart-tick" textAnchor="start">
          {formatProbability(risk)} töwekgelçilik
        </text>
        <line
          x1={x(shown)}
          x2={x(shown)}
          y1={PAD.top}
          y2={PAD.top + plotH}
          stroke="#e6e9f2"
          strokeOpacity={hover === null ? 0.35 : 0.6}
        />
        <path
          d={path((c) => c.exact)}
          fill="none"
          stroke={EXACT}
          strokeWidth={2}
          strokeLinejoin="round"
        />
        <path
          d={path((c) => c.nakamoto)}
          fill="none"
          stroke={NAKAMOTO}
          strokeWidth={2}
          strokeDasharray="5 3"
          strokeLinejoin="round"
        />
        {point && (
          <>
            <circle
              cx={x(shown)}
              cy={y(point.exact)}
              r={4}
              fill={EXACT}
              stroke="#121a33"
              strokeWidth={2}
            />
            <circle
              cx={x(shown)}
              cy={y(point.nakamoto)}
              r={4}
              fill={NAKAMOTO}
              stroke="#121a33"
              strokeWidth={2}
            />
          </>
        )}
        {curve.map((c, i) => (
          <rect
            key={c.z}
            data-z={c.z}
            x={x(i) - columnW / 2}
            y={PAD.top}
            width={columnW}
            height={plotH}
            fill="transparent"
            onPointerEnter={() => setHover(i)}
            onPointerLeave={() => setHover(null)}
          />
        ))}
        {[0, Math.round(maxZ / 2), maxZ].map((i) => (
          <text
            key={i}
            x={x(i)}
            y={H - 10}
            className="chart-tick"
            textAnchor={i === 0 ? 'start' : i === maxZ ? 'end' : 'middle'}
          >
            z = {i}
          </text>
        ))}
      </svg>
      <p className="chart-readout" data-testid="attack-readout">
        {point
          ? `z = ${point.z}: takyk ${formatProbability(point.exact)}, Nakamoto ${formatProbability(point.nakamoto)}`
          : ''}
      </p>
      <details className="chart-table">
        <summary>Tablisa</summary>
        <table>
          <thead>
            <tr>
              <th>z</th>
              <th>Takyk</th>
              <th>Nakamoto</th>
            </tr>
          </thead>
          <tbody>
            {curve.map((c) => (
              <tr key={c.z}>
                <td>{c.z}</td>
                <td>{formatProbability(c.exact)}</td>
                <td>{formatProbability(c.nakamoto)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
