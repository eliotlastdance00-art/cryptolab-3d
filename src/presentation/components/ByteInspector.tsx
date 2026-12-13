import { useState, type CSSProperties } from 'react';
import type { InspectedField } from '@application/index';
import { fieldColor } from '../scenes/fieldColors';
import { useI18n } from '../i18n';

const fieldStyle = (i: number) => ({ '--field': fieldColor(i) }) as CSSProperties;

export type ByteOrder = 'internal' | 'display';

interface Props {
  readonly fields: readonly InspectedField[];
  /** The field highlighted here and in the linked 3D scene. */
  readonly active: string | null;
  readonly onActive: (key: string | null) => void;
  readonly label: string;
}

const bytesOf = (hex: string) => hex.match(/../g) ?? [];

/**
 * Colour-coded raw bytes, field by field. Every field also carries a number
 * and a pattern, so it stays identifiable without colour. Hashes can be shown
 * in internal (wire) order or in the reversed order explorers display.
 */
export function ByteInspector({ fields, active, onActive, label }: Props) {
  const { t } = useI18n();
  const [order, setOrder] = useState<ByteOrder>('internal');
  const [copied, setCopied] = useState(false);
  const shown = (f: InspectedField) => (order === 'display' ? f.displayHex : f.hex);
  const wireHex = fields.map((f) => f.hex).join('');

  async function copy() {
    try {
      await navigator.clipboard.writeText(wireHex);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  const focusProps = (key: string) => ({
    onMouseEnter: () => onActive(key),
    onMouseLeave: () => onActive(null),
    onFocus: () => onActive(key),
    onBlur: () => onActive(null),
  });

  return (
    <section className="byte-inspector" aria-label={label}>
      <div className="byte-toolbar">
        <div className="tabs" role="group" aria-label={t('bytes.order')}>
          {(
            [
              ['internal', t('bytes.internal')],
              ['display', t('bytes.display')],
            ] as const
          ).map(([id, text]) => (
            <button
              key={id}
              className={order === id ? 'tab is-active' : 'tab'}
              aria-pressed={order === id}
              onClick={() => setOrder(id)}
            >
              {text}
            </button>
          ))}
        </div>
        <button className="tab" onClick={() => void copy()}>
          {t(copied ? 'bytes.copied' : 'bytes.copy')}
        </button>
      </div>

      <p className="byte-grid" data-testid="byte-grid">
        {fields.map((f, i) => (
          <span
            key={f.key}
            className={`byte-field field-${i}${active === f.key ? ' is-active' : ''}`}
            style={fieldStyle(i)}
            tabIndex={0}
            aria-label={`${i + 1}. ${f.label}: ${shown(f)}`}
            {...focusProps(f.key)}
          >
            <sup aria-hidden="true">{i + 1}</sup>
            {bytesOf(shown(f)).map((b, j) => (
              <span key={j} className="byte" aria-hidden="true">
                {b}
              </span>
            ))}
          </span>
        ))}
      </p>

      <ol className="byte-legend">
        {fields.map((f, i) => (
          <li
            key={f.key}
            className={`field-${i}${active === f.key ? ' is-active' : ''}`}
            style={fieldStyle(i)}
            {...focusProps(f.key)}
          >
            <span className="field-swatch" aria-hidden="true">
              {i + 1}
            </span>
            <div>
              <strong>{f.label}</strong>{' '}
              <span className="muted">
                {t('bytes.range', { from: f.start, to: f.end - 1, count: f.end - f.start })}
                {f.reversed && order === 'display' && ` · ${t('bytes.reversed')}`}
              </span>
              <code className="hex">{shown(f)}</code>
              <span className="field-meaning">{f.meaning}</span>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
