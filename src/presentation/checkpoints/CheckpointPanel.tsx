import { useState, type FormEvent } from 'react';
import {
  answerCheckpoint,
  labCheckpoints,
  summarizeCheckpoints,
  type Answer,
  type Checkpoint,
  type CheckpointView,
  type LabId,
  type Message,
} from '@application/index';
import { useDependencies } from '../app/dependencies';
import { useI18n, type Translator } from '../i18n';

const show = ({ t, translate, formatNumber }: Translator, cp: Checkpoint, a: Answer): string => {
  if (cp.kind === 'bool') return t(a ? 'checkpoint.yes' : 'checkpoint.no');
  if (cp.kind === 'choice') {
    const choice = cp.choices.find((c) => c.id === a);
    return choice ? translate(choice.label) : String(a);
  }
  return typeof a === 'number' ? formatNumber(a) : String(a);
};

/** Raw form value → typed answer; undefined until the learner has chosen. */
function parse(cp: Checkpoint, raw: string): Answer | undefined {
  if (raw.trim() === '') return undefined;
  if (cp.kind === 'bool') return raw === 'true';
  if (cp.kind === 'choice') return raw;
  const n = Number(raw);
  return Number.isFinite(n) ? n : undefined;
}

function AnswerInput({
  cp,
  value,
  onChange,
}: {
  cp: Checkpoint;
  value: string;
  onChange: (v: string) => void;
}) {
  const { t, translate } = useI18n();
  if (cp.kind === 'number')
    return (
      <input
        className="checkpoint-number"
        type="number"
        inputMode="numeric"
        aria-label={t('checkpoint.guessLabel')}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    );
  const options =
    cp.kind === 'bool'
      ? [
          { id: 'true', label: t('checkpoint.yes') },
          { id: 'false', label: t('checkpoint.no') },
        ]
      : cp.choices.map((c) => ({ id: c.id, label: translate(c.label) }));
  return (
    <div className="checkpoint-options">
      {options.map((o) => (
        <label key={o.id}>
          <input
            type="radio"
            name={cp.id}
            value={o.id}
            checked={value === o.id}
            onChange={() => onChange(o.id)}
          />
          {o.label}
        </label>
      ))}
    </div>
  );
}

function CheckpointItem({
  view,
  onAnswer,
}: {
  view: CheckpointView;
  onAnswer: (a: Answer) => void;
}) {
  const { checkpoint: cp, attempt } = view;
  const i18n = useI18n();
  const { t, translate } = i18n;
  const [raw, setRaw] = useState('');
  const answer = parse(cp, raw);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (answer !== undefined) onAnswer(answer);
  }

  return (
    <li
      className={
        attempt ? `checkpoint ${attempt.correct ? 'is-correct' : 'is-wrong'}` : 'checkpoint'
      }
    >
      <form onSubmit={submit}>
        <fieldset disabled={attempt !== undefined}>
          <legend>{translate(cp.prompt)}</legend>
          {!attempt && (
            <>
              <AnswerInput cp={cp} value={raw} onChange={setRaw} />
              <button type="submit" className="complete" disabled={answer === undefined}>
                {t('checkpoint.lock')}
              </button>
            </>
          )}
        </fieldset>
      </form>
      <div aria-live="polite">
        {attempt && attempt.answer !== null && (
          <div className="checkpoint-reveal">
            <p>
              <strong>{t(attempt.correct ? 'checkpoint.correct' : 'checkpoint.wrong')}</strong> ·{' '}
              {t('checkpoint.yourAnswer')} {show(i18n, cp, attempt.answer)} ·{' '}
              {t('checkpoint.truth')} <strong>{show(i18n, cp, attempt.truth)}</strong>
            </p>
            <p className="muted">{translate(attempt.explanation)}</p>
          </div>
        )}
      </div>
    </li>
  );
}

/**
 * Predict-then-reveal: each answer locks before the computed truth and its
 * explanation are shown. Results persist through the ProgressRepository.
 */
export function CheckpointPanel({ lab }: { lab: LabId }) {
  const { progress } = useDependencies();
  const [views, setViews] = useState(() => labCheckpoints(progress, lab));
  const { t, translate } = useI18n();
  const [error, setError] = useState<Message>();
  const summary = summarizeCheckpoints(views);

  function answer(id: string, a: Answer) {
    const result = answerCheckpoint(progress, lab, id, a);
    setError(result.ok ? undefined : result.error);
    setViews(labCheckpoints(progress, lab));
  }

  return (
    <section className="checkpoints" aria-labelledby="checkpoints-title">
      <header>
        <h2 id="checkpoints-title">{t('checkpoint.title')}</h2>
        <p className="muted" data-testid="checkpoint-summary">
          {t('checkpoint.summary', { ...summary })}
        </p>
      </header>
      <ol>
        {views.map((v) => (
          <CheckpointItem
            key={v.checkpoint.id}
            view={v}
            onAnswer={(a) => answer(v.checkpoint.id, a)}
          />
        ))}
      </ol>
      {error && (
        <p className="error" role="alert">
          {translate(error)}
        </p>
      )}
    </section>
  );
}
