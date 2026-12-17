import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { reviewProof, type Proof, type ProofLine } from '@application/index';
import { useI18n } from '../i18n';

/** The learner's arrangement; kept by the lab, so leaving this step loses nothing. */
export interface ProofDraft {
  readonly order: readonly string[];
  /** True once checked and not changed since. */
  readonly checked: boolean;
}
export const NEW_PROOF: ProofDraft = { order: [], checked: false };

const swap = (order: readonly string[], i: number, j: number) => {
  const next = [...order];
  [next[i], next[j]] = [next[j] as string, next[i] as string];
  return next;
};

/**
 * Put ready-made steps in order, with buttons rather than dragging, so it works
 * the same with a keyboard, a finger and a mouse.
 */
export function ProofBuilder({
  proof,
  draft,
  onChange,
}: {
  proof: Proof;
  draft: ProofDraft;
  onChange: (next: ProofDraft) => void;
}) {
  const { t, translate } = useI18n();
  const root = useRef<HTMLDivElement>(null);
  /** The button to focus after a change: the pressed one may have moved or gone. */
  const focusNext = useRef<string | null>(null);
  useLayoutEffect(() => {
    const wanted = focusNext.current;
    focusNext.current = null;
    if (wanted) root.current?.querySelector<HTMLElement>(`[data-focus="${wanted}"]`)?.focus();
  });

  const { order } = draft;
  const placed = order.flatMap((id) => proof.find((line) => line.id === id) ?? []);
  const pool = proof.filter((line) => !order.includes(line.id));
  const review = draft.checked ? reviewProof(proof, order) : undefined;
  const complete = review?.check.kind === 'complete';
  const problemAt =
    review?.check.kind === 'gap' || review?.check.kind === 'false' ? review.check.at : undefined;

  function arrange(next: readonly string[], focus: string) {
    focusNext.current = focus;
    onChange({ order: next, checked: false });
  }
  function add(line: ProofLine) {
    const neighbour = pool[pool.indexOf(line) + 1] ?? pool[pool.indexOf(line) - 1];
    arrange([...order, line.id], neighbour ? `add-${neighbour.id}` : 'check');
  }
  const move = (from: number, to: number, way: 'up' | 'down') => {
    const atEnd = to === (way === 'up' ? 0 : order.length - 1);
    const button = atEnd ? (way === 'up' ? 'down' : 'up') : way;
    arrange(swap(order, from, to), `${button}-${order[from]}`);
  };

  const reasonOf = (line: ProofLine, at: number): ReactNode =>
    (complete || (review?.check.kind === 'false' && at === problemAt)) && (
      <span className="proof-reason">{translate(line.reason)}</span>
    );

  return (
    <div className="proof" ref={root}>
      <h3>{t('proof.yours')}</h3>
      {placed.length === 0 && <p className="muted">{t('proof.empty')}</p>}
      <ol className="proof-lines">
        {placed.map((line, i) => (
          <li key={line.id} className={i === problemAt ? 'is-broken' : undefined}>
            <span>
              {translate(line.text)}
              {reasonOf(line, i)}
            </span>
            {!complete && (
              <span className="proof-moves">
                <button
                  type="button"
                  data-focus={`up-${line.id}`}
                  aria-label={t('proof.up', { line: i + 1 })}
                  disabled={i === 0}
                  onClick={() => move(i, i - 1, 'up')}
                >
                  ↑
                </button>
                <button
                  type="button"
                  data-focus={`down-${line.id}`}
                  aria-label={t('proof.down', { line: i + 1 })}
                  disabled={i === placed.length - 1}
                  onClick={() => move(i, i + 1, 'down')}
                >
                  ↓
                </button>
                <button
                  type="button"
                  aria-label={t('proof.remove', { line: i + 1 })}
                  onClick={() =>
                    arrange(
                      order.filter((id) => id !== line.id),
                      `add-${line.id}`,
                    )
                  }
                >
                  ✕
                </button>
              </span>
            )}
          </li>
        ))}
      </ol>

      {!complete && (
        <button
          type="button"
          className="complete"
          data-focus="check"
          onClick={() => onChange({ order, checked: true })}
        >
          {t('proof.check')}
        </button>
      )}
      <p role="status" className={complete ? 'proof-verdict is-right' : 'proof-verdict'}>
        {review && translate(review.text)}
      </p>

      {complete
        ? pool.map((line) => (
            <p key={line.id} className="muted">
              {t('proof.spare')} «{translate(line.text)}» {translate(line.reason)}
            </p>
          ))
        : pool.length > 0 && (
            <>
              <h3>{t('proof.pool')}</h3>
              <ul className="proof-pool">
                {pool.map((line) => (
                  <li key={line.id}>
                    <button
                      type="button"
                      data-focus={`add-${line.id}`}
                      aria-label={t('proof.add', { text: translate(line.text) })}
                      onClick={() => add(line)}
                    >
                      {translate(line.text)}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
    </div>
  );
}
