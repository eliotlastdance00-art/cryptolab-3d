import type { ReactNode } from 'react';
import { useI18n } from '../i18n';

/** A lab walked in parts: numbered tabs, the open part, and a button to the next one. */
export function LabParts<T extends string>({
  parts,
  part,
  labelOf,
  onChange,
  panel,
  figure,
}: {
  parts: readonly T[];
  part: T;
  labelOf: (part: T) => string;
  onChange: (part: T) => void;
  panel: ReactNode;
  figure: ReactNode;
}) {
  const { t } = useI18n();
  const next = parts[parts.indexOf(part) + 1];
  return (
    <div className="lab-layout">
      <div className="lab-panel parts-panel">
        <nav className="tabs" aria-label={t('parts.label')}>
          {parts.map((p, i) => (
            <button
              key={p}
              type="button"
              className={p === part ? 'tab is-active' : 'tab'}
              aria-current={p === part ? 'step' : undefined}
              onClick={() => onChange(p)}
            >
              {i + 1}. {labelOf(p)}
            </button>
          ))}
        </nav>
        {panel}
        {next && (
          <div className="stepper">
            <button type="button" className="complete" onClick={() => onChange(next)}>
              {t('parts.next')}
            </button>
          </div>
        )}
      </div>
      <figure className="lab-figure">{figure}</figure>
    </div>
  );
}
