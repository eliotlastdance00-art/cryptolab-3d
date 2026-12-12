import { useState } from 'react';
import type { HistogramBin } from '@application/index';

export interface HistogramChartProps {
  readonly bins: readonly HistogramBin[];
  /** Text overrides; the defaults describe the proof-of-work experiment. */
  readonly text?: Partial<HistogramText>;
}

export interface HistogramText {
  readonly caption: string;
  readonly ariaLabel: string;
  readonly observed: string;
  readonly expected: string;
  readonly column: string;
  readonly hint: string;
  readonly binLabel: (b: HistogramBin) => string;
  readonly readout: (b: HistogramBin, label: string) => string;
}

const DEFAULT_TEXT: HistogramText = {
  caption: 'Tapylýança edilen synanyşyklaryň sany',
  ariaLabel: 'Synanyşyklaryň histogrammasy we geometrik paýlanyş',
  observed: 'synag',
  expected: 'nazaryýet (geometrik)',
  column: 'Synanyşyk',
  hint: 'Sütüniň üstünde saklaň',
  binLabel: (b) => (Number.isFinite(b.to) ? `${b.from}–${b.to}` : `${b.from}+`),
  readout: (b, label) =>
    `${label} synanyşyk: ${b.observed} gezek (garaşylýan ${b.expected.toFixed(1)})`,
};

const W = 340;
const H = 170;
const PAD = { left: 30, right: 8, top: 12, bottom: 24 };
// Validated pair on the dark panel (dataviz validator: CVD ΔE ≥ 14, contrast ≥ 3:1).
const OBSERVED = '#20b2a0';
const EXPECTED = '#d9822b';

/** Observed attempt counts (bars) against the geometric distribution (line). */
export function HistogramChart({ bins, text }: HistogramChartProps) {
  const copy = { ...DEFAULT_TEXT, ...text };
  const rangeLabel = copy.binLabel;
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...bins.map((b) => Math.max(b.observed, b.expected)));
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const slot = plotW / bins.length;
  const y = (v: number) => PAD.top + (1 - v / max) * plotH;
  const line = bins
    .map(
      (b, i) =>
        `${i ? 'L' : 'M'}${(PAD.left + slot * (i + 0.5)).toFixed(1)},${y(b.expected).toFixed(1)}`,
    )
    .join('');
  const active = hover !== null ? bins[hover] : undefined;

  return (
    <figure className="chart">
      <figcaption>{copy.caption}</figcaption>
      <div className="chart-legend">
        <span>
          <i style={{ background: OBSERVED }} /> {copy.observed}
        </span>
        <span>
          <i className="line" style={{ background: EXPECTED }} /> {copy.expected}
        </span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={copy.ariaLabel}>
        {[0, Math.round(max / 2), Math.round(max)].map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} className="chart-grid" />
            <text x={PAD.left - 4} y={y(t) + 3} className="chart-tick" textAnchor="end">
              {t}
            </text>
          </g>
        ))}
        {bins.map((b, i) => {
          const x = PAD.left + slot * i + 1;
          const top = y(b.observed);
          return (
            <g key={i} onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)}>
              <rect
                x={PAD.left + slot * i}
                y={PAD.top}
                width={slot}
                height={plotH}
                fill="transparent"
              />
              <path
                d={`M${x},${PAD.top + plotH} V${top + 2} q0,-2 2,-2 h${slot - 6} q2,0 2,2 V${PAD.top + plotH} Z`}
                fill={OBSERVED}
                opacity={hover === null || hover === i ? 1 : 0.55}
              />
            </g>
          );
        })}
        <path
          d={line}
          fill="none"
          stroke={EXPECTED}
          strokeWidth={2}
          strokeLinejoin="round"
          pointerEvents="none"
        />
        {[0, Math.floor(bins.length / 2), bins.length - 1].map((i) => {
          const b = bins[i];
          return b ? (
            <text
              key={i}
              x={PAD.left + slot * (i + 0.5)}
              y={H - 8}
              className="chart-tick"
              textAnchor="middle"
            >
              {rangeLabel(b)}
            </text>
          ) : null;
        })}
      </svg>
      <p className="chart-readout" data-testid="histogram-readout">
        {active ? copy.readout(active, rangeLabel(active)) : copy.hint}
      </p>
      <details className="chart-table">
        <summary>Tablisa</summary>
        <table>
          <thead>
            <tr>
              <th>{copy.column}</th>
              <th>{copy.observed}</th>
              <th>{copy.expected}</th>
            </tr>
          </thead>
          <tbody>
            {bins.map((b) => (
              <tr key={b.from}>
                <td>{rangeLabel(b)}</td>
                <td>{b.observed}</td>
                <td>{b.expected.toFixed(1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
