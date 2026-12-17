import { useState, type FormEvent } from 'react';
import {
  asksVerdict,
  describeStatus,
  HUNTER_CLAIMS,
  isSettled,
  judgePrediction,
  message,
  NEW_HUNT,
  parseWhole,
  PREDICTIONS,
  searchCases,
  tryCase,
  VERDICTS,
  type Hunt,
  type HunterClaim,
  type Message,
  type MessageResult,
} from '@application/index';
import { useI18n } from '../../i18n';
import { useSharedParams, useShareSnapshot } from '../../share/SharedState';
import { CasePicture } from './CasePicture';
import { LongNumbers } from './LongNumbers';

/** What the learner has done with one claim, plus what is on screen for it. */
interface Attempt {
  readonly hunt: Hunt;
  readonly input: string;
  /** The case drawn on the right. */
  readonly shown?: bigint;
  readonly error?: Message;
}

const start = (claim: HunterClaim, input = String(claim.from)): Attempt => ({
  hunt: NEW_HUNT,
  input,
});

function Evidence({ hunt }: { hunt: Hunt }) {
  const { t } = useI18n();
  if (!hunt.evidence) return null;
  return (
    <p role="status">
      {hunt.evidence.kind === 'checked'
        ? t('hunter.search.none', { from: hunt.evidence.from, upTo: hunt.evidence.upTo })
        : t('hunter.search.found', { n: hunt.evidence.counterexample })}
    </p>
  );
}

/** The end of a claim: its real status, the reason and the source. */
function Truth({
  claim,
  hunt,
  onShow,
}: {
  claim: HunterClaim;
  hunt: Hunt;
  onShow: (n: bigint) => void;
}) {
  const { t, translate } = useI18n();
  const { status } = claim;
  const known = status.kind === 'refuted' ? status.counterexample : undefined;
  const seen = hunt.trials.some((trial) => trial.n === known);
  return (
    <section className="hunter-truth" aria-label={t('hunter.answer.title')}>
      <p className={`claim-status is-${status.kind}`} data-testid="claim-status">
        <LongNumbers text={translate(describeStatus(status))} />
      </p>
      {hunt.prediction && <p>{t(`hunter.answer.${judgePrediction(claim, hunt.prediction)}`)}</p>}
      <p>{translate(claim.why)}</p>
      {known !== undefined && !seen && (
        <button type="button" className="tab" onClick={() => onShow(known)}>
          {t('hunter.answer.show')}
        </button>
      )}
      <p className="muted">
        {t('hunter.answer.source')}{' '}
        <a href={claim.source.url} target="_blank" rel="noreferrer">
          {claim.source.label}
        </a>
      </p>
    </section>
  );
}

interface StepProps {
  readonly claim: HunterClaim;
  readonly attempt: Attempt;
  readonly onChange: (next: Attempt) => void;
}

/** Applies a hunt step: a refusal becomes an error, a success moves the hunt on. */
function advance(
  attempt: Attempt,
  result: MessageResult<Hunt>,
  shown: bigint | undefined = attempt.shown,
  input = attempt.input,
): Attempt {
  const { hunt, shown: before } = attempt;
  if (!result.ok)
    return { hunt, input, error: result.error, ...(before !== undefined && { shown: before }) };
  return { hunt: result.value, input, ...(shown !== undefined && { shown }) };
}

const checkCase = (claim: HunterClaim, attempt: Attempt, n: bigint): Attempt =>
  advance(attempt, tryCase(claim, attempt.hunt, n), n, String(n));

/** Steps 1 and 2: predict, then try numbers. */
function HuntSteps({ claim, attempt, onChange }: StepProps) {
  const { t, translate } = useI18n();
  const { hunt, input, error } = attempt;
  const typed = parseWhole(input);

  const check = (n: bigint) => onChange(checkCase(claim, attempt, n));

  function submit(e: FormEvent) {
    e.preventDefault();
    if (typed === undefined) onChange({ ...attempt, error: message('hunter.try.notWhole') });
    else check(typed);
  }
  function search() {
    const result = searchCases(claim, hunt);
    const found =
      result.ok && result.value.evidence?.kind === 'refuted'
        ? result.value.evidence.counterexample
        : undefined;
    onChange(advance(attempt, result, found));
  }

  return (
    <>
      <fieldset className="hunter-choices">
        <legend>{t('hunter.predict.ask')}</legend>
        {PREDICTIONS.map((p) => (
          <label key={p}>
            <input
              type="radio"
              name={`predict-${claim.id}`}
              checked={hunt.prediction === p}
              // The guess locks once there is something to judge it by.
              disabled={isSettled(hunt) && hunt.prediction !== p}
              onChange={() => onChange({ ...attempt, hunt: { ...hunt, prediction: p } })}
            />
            {t(`hunter.predict.${p}`)}
          </label>
        ))}
      </fieldset>

      {hunt.prediction && (
        <section className="hunter-try" aria-labelledby="hunter-try-title">
          <h3 id="hunter-try-title">{t('hunter.try.title')}</h3>
          <form className="stepper" onSubmit={submit}>
            <label className="hunter-n">
              {t('hunter.try.label')}
              <input
                type="text"
                inputMode="numeric"
                autoComplete="off"
                value={input}
                aria-invalid={error !== undefined}
                onChange={(e) =>
                  onChange({
                    hunt,
                    input: e.target.value,
                    ...(attempt.shown !== undefined && { shown: attempt.shown }),
                  })
                }
              />
            </label>
            <button type="submit">{t('hunter.try.check')}</button>
            <button
              type="button"
              aria-label={t('hunter.try.less')}
              disabled={typed === undefined || typed <= claim.from}
              onClick={() => typed !== undefined && check(typed - 1n)}
            >
              −1
            </button>
            <button
              type="button"
              aria-label={t('hunter.try.more')}
              disabled={typed === undefined || typed >= claim.maxCase}
              onClick={() => typed !== undefined && check(typed + 1n)}
            >
              +1
            </button>
          </form>
          {error && (
            <p className="error" role="alert">
              {translate(error)}
            </p>
          )}
          {hunt.trials.length > 0 && (
            <ul className="hunter-trials" aria-label={t('hunter.trials')}>
              {hunt.trials.map((trial) => (
                <li key={String(trial.n)}>
                  <button
                    type="button"
                    className={trial.breaks ? 'is-broken' : undefined}
                    aria-pressed={attempt.shown === trial.n}
                    aria-label={t(trial.breaks ? 'hunter.trial.breaks' : 'hunter.trial.holds', {
                      n: trial.n,
                    })}
                    onClick={() => onChange({ ...attempt, shown: trial.n })}
                  >
                    {String(trial.n)} {trial.breaks ? '✗' : '✓'}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <button type="button" className="tab" onClick={search} disabled={!!hunt.evidence}>
            {t('hunter.try.search')}
          </button>
          <Evidence hunt={hunt} />
        </section>
      )}
    </>
  );
}

/** Steps 3 and 4: what the evidence is worth, then the truth. */
function Conclusion({ claim, attempt, onChange }: StepProps) {
  const { t } = useI18n();
  const { hunt } = attempt;
  return (
    <>
      {(asksVerdict(hunt) || hunt.verdict) && (
        <fieldset className="hunter-choices">
          <legend>{t('hunter.verdict.ask')}</legend>
          {VERDICTS.map((v) => (
            <label key={v}>
              <input
                type="radio"
                name={`verdict-${claim.id}`}
                checked={hunt.verdict === v}
                disabled={hunt.verdict !== undefined && hunt.verdict !== v}
                onChange={() => onChange({ ...attempt, hunt: { ...hunt, verdict: v } })}
              />
              {t(`hunter.verdict.${v}`)}
            </label>
          ))}
        </fieldset>
      )}
      {hunt.verdict && (
        <p className={hunt.verdict === 'checked' ? 'is-right' : undefined} role="status">
          {t(hunt.verdict === 'checked' ? 'hunter.verdict.right' : 'hunter.verdict.wrong')}
        </p>
      )}
      {isSettled(hunt) && (
        <Truth claim={claim} hunt={hunt} onShow={(n) => onChange(checkCase(claim, attempt, n))} />
      )}
    </>
  );
}

/**
 * Counterexample hunter: predict, try to break the claim, judge what the
 * evidence is worth, and only then see the truth. Flat drawings on purpose:
 * here the third dimension would add nothing.
 */
export default function HunterLab() {
  const { t, translate } = useI18n();
  const shared = useSharedParams();
  const [index, setIndex] = useState(() => shared.get('claim', 1) - 1);
  const [attempts, setAttempts] = useState<readonly Attempt[]>(() =>
    HUNTER_CLAIMS.map((c, i) =>
      start(c, i === index ? shared.get('n', String(c.from)) : undefined),
    ),
  );
  const claim = HUNTER_CLAIMS[index];
  const attempt = attempts[index];
  useShareSnapshot({ claim: index + 1, n: attempt?.input.slice(0, 40) ?? '' });
  if (!claim || !attempt) return null;

  const update = (next: Attempt) => setAttempts(attempts.map((a, i) => (i === index ? next : a)));
  const view = attempt.shown === undefined ? undefined : claim.look(attempt.shown);
  const concluding = asksVerdict(attempt.hunt) || isSettled(attempt.hunt);
  const broken = attempt.shown !== undefined && !claim.holds(attempt.shown);

  return (
    <div className="hunter">
      <div className="lab-panel hunter-steps">
        <nav className="tabs" aria-label={t('hunter.claims')}>
          {HUNTER_CLAIMS.map((c, i) => {
            const done = isSettled(attempts[i]?.hunt ?? NEW_HUNT);
            return (
              <button
                key={c.id}
                type="button"
                className={i === index ? 'tab is-active' : 'tab'}
                aria-current={i === index ? 'step' : undefined}
                aria-label={t(done ? 'hunter.tabDone' : 'hunter.tab', { n: i + 1 })}
                onClick={() => setIndex(i)}
              >
                {i + 1}
                {done && ' ✓'}
              </button>
            );
          })}
        </nav>
        <h2 className="hunter-statement">{translate(claim.statement)}</h2>
        <HuntSteps claim={claim} attempt={attempt} onChange={update} />
      </div>

      <figure className={broken ? 'hunter-case is-broken' : 'hunter-case'}>
        {view && <CasePicture picture={view.picture} />}
        <figcaption aria-live="polite" data-testid="case">
          <LongNumbers text={view ? translate(view.text) : t('hunter.empty')} />
        </figcaption>
      </figure>

      {concluding && (
        <div className="lab-panel hunter-conclusion">
          <Conclusion claim={claim} attempt={attempt} onChange={update} />
          {isSettled(attempt.hunt) && (
            <div className="stepper">
              {index < HUNTER_CLAIMS.length - 1 && (
                <button type="button" className="complete" onClick={() => setIndex(index + 1)}>
                  {t('hunter.next')}
                </button>
              )}
              <button type="button" onClick={() => update(start(claim))}>
                {t('hunter.restart')}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
