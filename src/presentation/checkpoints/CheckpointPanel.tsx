import { useState, type FormEvent } from 'react';
import {
  answerCheckpoint,
  labCheckpoints,
  summarizeCheckpoints,
  type Answer,
  type Checkpoint,
  type CheckpointView,
  type LabId,
} from '@application/index';
import { useDependencies } from '../app/dependencies';

const show = (cp: Checkpoint, a: Answer): string => {
  if (cp.kind === 'bool') return a ? 'Hawa' : 'Ýok';
  if (cp.kind === 'choice') return cp.choices.find((c) => c.id === a)?.label ?? String(a);
  return typeof a === 'number' ? a.toLocaleString('en-US') : String(a);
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
  if (cp.kind === 'number')
    return (
      <input
        className="checkpoint-number"
        type="number"
        inputMode="numeric"
        aria-label="Siziň çaklamaňyz"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    );
  const options =
    cp.kind === 'bool'
      ? [
          { id: 'true', label: 'Hawa' },
          { id: 'false', label: 'Ýok' },
        ]
      : cp.choices;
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
          <legend>{cp.prompt}</legend>
          {!attempt && (
            <>
              <AnswerInput cp={cp} value={raw} onChange={setRaw} />
              <button type="submit" className="complete" disabled={answer === undefined}>
                Jogaby berkit
              </button>
            </>
          )}
        </fieldset>
      </form>
      <div aria-live="polite">
        {attempt && attempt.answer !== null && (
          <div className="checkpoint-reveal">
            <p>
              <strong>{attempt.correct ? '✓ Dogry' : '✗ Ýalňyş'}</strong> · siziň jogabyňyz:{' '}
              {show(cp, attempt.answer)} · hasaplanan netije:{' '}
              <strong>{show(cp, attempt.truth)}</strong>
            </p>
            <p className="muted">{attempt.explanation}</p>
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
  const [error, setError] = useState<string>();
  const summary = summarizeCheckpoints(views);

  function answer(id: string, a: Answer) {
    const result = answerCheckpoint(progress, lab, id, a);
    setError(result.ok ? undefined : result.error);
    setViews(labCheckpoints(progress, lab));
  }

  return (
    <section className="checkpoints" aria-labelledby="checkpoints-title">
      <header>
        <h2 id="checkpoints-title">Öňünden çakla, soň barla</h2>
        <p className="muted" data-testid="checkpoint-summary">
          {summary.answered} / {summary.total} jogap berildi · {summary.correct} dogry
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
          {error}
        </p>
      )}
    </section>
  );
}
