import { useState, type PointerEvent } from 'react';
import type { RoundingStep } from '@application/index';
import { useI18n } from '../../i18n';

const W = 400;
const H = 220;
const PAD = { left: 30, right: 12, top: 14, bottom: 34 };
/** Checked against the panel for contrast and colour blindness. */
const EXACT = '#20b2a0';
const FLOAT = '#d97706';
const MAX_DECIMALS = 20;

/** Correct decimals of the same polygon, on whole numbers and on computer numbers. */
export function RoundingChart({
  steps,
  current,
}: {
  steps: readonly RoundingStep[];
  current: number;
}) {
  const { t, formatNumber } = useI18n();
  const [hover, setHover] = useState<number | null>(null);
  const last = steps.length - 1;
  const x = (i: number) => PAD.left + (i / last) * (W - PAD.left - PAD.right);
  const y = (d: number) => PAD.top + (1 - d / MAX_DECIMALS) * (H - PAD.top - PAD.bottom);
  const line = (of: (step: RoundingStep) => number) =>
    steps.map((s, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(of(s)).toFixed(1)}`).join('');
  const shown = hover ?? current;
  const step = steps[shown];

  const onMove = (e: PointerEvent<SVGRectElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * W;
    const share = (px - PAD.left) / (W - PAD.left - PAD.right);
    setHover(Math.round(Math.min(Math.max(share, 0), 1) * last));
  };

  return (
    <div className="chart rounding-chart">
      <p className="chart-title">{t('digits.chart.title')}</p>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t('digits.chart.label')}>
        {[0, 5, 10, 15, 20].map((d) => (
          <g key={d}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(d)} y2={y(d)} className="chart-grid" />
            <text x={PAD.left - 6} y={y(d) + 4} className="chart-tick" textAnchor="end">
              {d}
            </text>
          </g>
        ))}
        {[0, 10, 20, 30].map((i) => (
          <text key={i} x={x(i)} y={H - 20} className="chart-tick" textAnchor="middle">
            {i}
          </text>
        ))}
        <text x={(W + PAD.left) / 2} y={H - 5} className="chart-tick" textAnchor="middle">
          {t('digits.chart.x')}
        </text>
        <path d={line((s) => s.exactCorrect)} fill="none" stroke={EXACT} strokeWidth={2} />
        <path d={line((s) => s.floatCorrect)} fill="none" stroke={FLOAT} strokeWidth={2} />
        <line
          x1={x(shown)}
          x2={x(shown)}
          y1={PAD.top}
          y2={H - PAD.bottom}
          className="chart-cursor"
        />
        <text x={x(24)} y={y(16.4)} className="chart-name" textAnchor="end">
          {t('digits.exact')}
        </text>
        <text x={x(30)} y={y(2)} className="chart-name" textAnchor="end">
          {t('digits.float')}
        </text>
        {step &&
          (
            [
              [step.exactCorrect, EXACT],
              [step.floatCorrect, FLOAT],
            ] as const
          ).map(([d, colour]) => (
            <circle
              key={colour}
              cx={x(shown)}
              cy={y(d)}
              r={4.5}
              fill={colour}
              stroke="var(--panel)"
              strokeWidth={2}
            />
          ))}
        <rect
          width={W}
          height={H}
          fill="transparent"
          onPointerMove={onMove}
          onPointerLeave={() => setHover(null)}
        />
      </svg>
      {step && (
        <p className="chart-readout" data-testid="chart-readout">
          {t('digits.chart.readout', {
            sides: step.sides,
            exact: step.exactCorrect,
            float: step.floatCorrect,
          })}
        </p>
      )}
      <details className="chart-table">
        <summary>{t('digits.chart.table')}</summary>
        <table>
          <thead>
            <tr>
              <th>{t('digits.chart.sides')}</th>
              <th>{t('digits.exact')}</th>
              <th>{t('digits.float')}</th>
            </tr>
          </thead>
          <tbody>
            {steps.map((s) => (
              <tr key={String(s.sides)}>
                <td>{formatNumber(Number(s.sides))}</td>
                <td>{s.exactCorrect}</td>
                <td>{s.floatCorrect}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
