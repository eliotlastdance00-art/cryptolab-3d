import { useId, useMemo, useState, type ReactNode } from 'react';
import {
  ARCHIMEDES_DOUBLINGS,
  CHECK_DECIMALS,
  compareMethods,
  crossCheck,
  DECIMAL_GUESSES,
  describeStatus,
  DIGIT_PARTS,
  DIGIT_SIZES,
  DIGIT_SOURCES,
  EVERY_RUN_STATUS,
  MAX_DOUBLINGS,
  MAX_RUN_LENGTH,
  MAX_SKIPPED_TERM,
  MAX_STEPS,
  MIN_SKIPPED_TERM,
  roundingPhase,
  roundingSteps,
  searchDigits,
  SHANKS_TERM,
  squeezePi,
  type DecimalGuess,
  type DigitPart,
  type DigitSize,
} from '@application/index';
import { Choices, Slider, SourceLink } from '../../components/LabControls';
import { LabParts } from '../../components/LabParts';
import { ComputeStatus } from '../../compute/ComputeStatus';
import { useCompute } from '../../compute/useCompute';
import { useI18n } from '../../i18n';
import { useSharedParams, useShareSnapshot } from '../../share/SharedState';
import { DigitBlock, DigitText, DigitWindow } from './DigitText';
import { RoundingChart } from './RoundingChart';
import { SqueezePicture } from './SqueezePicture';

const decimalsOf = (pi: string): number => pi.length - 2;

/** Chooses a size and computes it off the page's thread, with progress and a stop button. */
function DigitsRunner({
  size,
  onSize,
  job,
}: {
  size: DigitSize;
  onSize: (size: DigitSize) => void;
  job: ReturnType<typeof useCompute<'pi-digits'>>;
}) {
  const { t, formatNumber } = useI18n();
  return (
    <div className="digit-runner">
      <Choices
        legend={t('digits.run.size')}
        name="digit-size"
        options={DIGIT_SIZES}
        value={size}
        labelOf={(n) => formatNumber(n)}
        onChange={onSize}
      />
      <div className="stepper">
        <button type="button" onClick={() => job.start({ formula: 'machin', decimals: size })}>
          {t('digits.run.start')}
        </button>
      </div>
      <ComputeStatus {...job} onStop={job.stop} />
    </div>
  );
}

/** Two rows that should read the same, cut around the place they differ. */
function CheckFigure({ skipped }: { skipped: number | undefined }) {
  const { t } = useI18n();
  const { machin, gauss, differsAt } = useMemo(() => crossCheck(skipped), [skipped]);
  const at = differsAt ?? CHECK_DECIMALS - 19;
  const row = (value: string, wrong: boolean) => (
    <DigitWindow value={value} at={at} length={differsAt ? 20 : 0} wrong={wrong} />
  );
  return (
    <>
      <dl className="digit-rows">
        <dt>Machin</dt>
        <dd>{row(machin, true)}</dd>
        <dt>Gauss</dt>
        <dd>{row(gauss, false)}</dd>
      </dl>
      <figcaption role="status" data-testid="check">
        {differsAt
          ? t('digits.check.differ', { at: differsAt })
          : t('digits.check.same', { count: CHECK_DECIMALS })}
      </figcaption>
    </>
  );
}

/**
 * How are the digits of π computed, and how do we know they are right? Guess,
 * squeeze, watch rounding break it, go faster, check, then meet an open question.
 */
export default function DigitsLab() {
  const { t, translate, formatNumber } = useI18n();
  const shared = useSharedParams();
  const runId = useId();
  const [part, setPart] = useState(() => shared.get('part', 'predict') as DigitPart);
  const [guess, setGuess] = useState<DecimalGuess>();
  const [doublings, setDoublings] = useState(() => shared.get('doublings', 0));
  const [floats, setFloats] = useState(() => shared.get('floats', 0));
  const [steps, setSteps] = useState(() => shared.get('steps', 5));
  const [size, setSize] = useState(() => Number(shared.get('size', '1000')) as DigitSize);
  const [mistake, setMistake] = useState(() => shared.get('mistake', false));
  const [skipped, setSkipped] = useState(() => shared.get('skipped', SHANKS_TERM));
  // Never shared: it may be someone's birthday.
  const [run, setRun] = useState('');
  useShareSnapshot({ part, doublings, floats, steps, size: String(size), mistake, skipped });
  const job = useCompute('pi-digits');

  const squeeze = useMemo(() => squeezePi(doublings), [doublings]);
  const rounding = useMemo(() => roundingSteps(), []);
  const rounded = rounding[floats];
  const methods = useMemo(() => compareMethods(steps), [steps]);
  const found = job.value === undefined ? undefined : searchDigits(job.value, run);
  const runner = <DigitsRunner size={size} onSize={setSize} job={job} />;
  const atArchimedes = doublings === ARCHIMEDES_DOUBLINGS;
  const guessedRight = guess === squeezePi(ARCHIMEDES_DOUBLINGS).certain;

  const views: Record<DigitPart, { panel: ReactNode; figure: ReactNode }> = {
    predict: {
      panel: (
        <>
          <p>{t('digits.predict.note')}</p>
          <Choices
            legend={t('digits.predict.ask')}
            name="decimal-guess"
            options={DECIMAL_GUESSES}
            value={guess}
            labelOf={(n) => formatNumber(n)}
            onChange={setGuess}
          />
        </>
      ),
      figure: (
        <>
          <SqueezePicture sides={6n} />
          <figcaption>{t('digits.predict.caption')}</figcaption>
        </>
      ),
    },
    squeeze: {
      panel: (
        <>
          <h2>{t('digits.squeeze.title')}</h2>
          <p>{t('digits.squeeze.text')}</p>
          <Slider
            label={t('digits.doublings', { count: doublings })}
            value={doublings}
            min={0}
            max={MAX_DOUBLINGS}
            onChange={setDoublings}
          />
          <p role="status" className={guessedRight ? 'is-right' : undefined}>
            {atArchimedes &&
              guess !== undefined &&
              t(guessedRight ? 'digits.squeeze.right' : 'digits.squeeze.wrong')}
          </p>
          <p className="muted">{t('digits.squeeze.gain')}</p>
          <p className="muted">
            <SourceLink source={DIGIT_SOURCES.history} />
          </p>
        </>
      ),
      figure: (
        <>
          <SqueezePicture sides={squeeze.sides} />
          <dl className="digit-rows">
            <dt>{t('digits.outer')}</dt>
            <dd>
              <DigitText value={squeeze.upper} certain={squeeze.certain} places={20} />
            </dd>
            <dt>{t('digits.inner')}</dt>
            <dd>
              <DigitText value={squeeze.lower} certain={squeeze.certain} places={20} />
            </dd>
          </dl>
          <figcaption aria-live="polite" data-testid="certain">
            {t('digits.squeeze.certain', { sides: squeeze.sides, count: squeeze.certain })}
          </figcaption>
        </>
      ),
    },
    break: {
      panel: (
        <>
          <h2>{t('digits.break.title')}</h2>
          <p>{t('digits.break.text')}</p>
          <Slider
            label={t('digits.doublings', { count: floats })}
            value={floats}
            min={0}
            max={MAX_DOUBLINGS}
            onChange={setFloats}
          />
          <p role="status">{t(`digits.break.${roundingPhase(rounding, floats)}`)}</p>
          <details className="why">
            <summary>{t('digits.break.why')}</summary>
            <p>{t('digits.break.because')}</p>
            <p>
              <SourceLink source={DIGIT_SOURCES.rounding} />
            </p>
          </details>
        </>
      ),
      figure: (
        <>
          {rounded && (
            <dl className="digit-rows">
              <dt>{t('digits.exact')}</dt>
              <dd>
                <DigitText value={rounded.exact} certain={rounded.exactCorrect} places={15} />
              </dd>
              <dt>{t('digits.float')}</dt>
              <dd data-testid="float">
                <DigitText value={rounded.float} certain={rounded.floatCorrect} places={15} />
              </dd>
            </dl>
          )}
          <RoundingChart steps={rounding} current={floats} />
        </>
      ),
    },
    faster: {
      panel: (
        <>
          <h2>{t('digits.faster.title')}</h2>
          <p className="digit-formula">π = 16 · arctan(1/5) − 4 · arctan(1/239)</p>
          <p>{t('digits.faster.text')}</p>
          <Slider
            label={t('digits.faster.steps', { count: steps })}
            value={steps}
            min={1}
            max={MAX_STEPS}
            onChange={setSteps}
          />
          {runner}
          <p className="muted">{t('digits.faster.cost')}</p>
          <p className="muted">
            <SourceLink source={DIGIT_SOURCES.machin} />
          </p>
        </>
      ),
      figure: (
        <>
          <table className="digit-methods">
            <caption>{t('digits.faster.caption', { count: steps })}</caption>
            <thead>
              <tr>
                <th scope="col">{t('digits.faster.method')}</th>
                <th scope="col">{t('digits.faster.correct')}</th>
              </tr>
            </thead>
            <tbody>
              {methods.map(({ method, correct }) => (
                <tr key={method}>
                  <th scope="row">{t(`digits.method.${method}`)}</th>
                  <td>{correct}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {job.value === undefined ? (
            <figcaption className="muted">{t('digits.run.none')}</figcaption>
          ) : (
            <>
              <DigitBlock value={job.value} />
              <figcaption role="status">
                {t('digits.run.done', { count: decimalsOf(job.value) })}
              </figcaption>
            </>
          )}
        </>
      ),
    },
    check: {
      panel: (
        <>
          <h2>{t('digits.check.title')}</h2>
          <p>{t('digits.check.story')}</p>
          <p>{t('digits.check.text')}</p>
          <label className="digit-mistake">
            <input
              type="checkbox"
              checked={mistake}
              onChange={(e) => setMistake(e.target.checked)}
            />
            {t('digits.check.mistake')}
          </label>
          {mistake && (
            <Slider
              label={t('digits.check.term', { term: skipped })}
              value={skipped}
              min={MIN_SKIPPED_TERM}
              max={MAX_SKIPPED_TERM}
              onChange={setSkipped}
            />
          )}
          <p className="muted">{t(mistake ? 'digits.check.which' : 'digits.check.meaning')}</p>
          <p className="muted">
            <SourceLink source={DIGIT_SOURCES.history} />
            {'; '}
            <SourceLink source={DIGIT_SOURCES.machin} />
            {'; '}
            <SourceLink source={DIGIT_SOURCES.digits} />
          </p>
        </>
      ),
      figure: <CheckFigure skipped={mistake ? skipped : undefined} />,
    },
    open: {
      panel: (
        <>
          <p className={`claim-status is-${EVERY_RUN_STATUS.kind}`}>
            {translate(describeStatus(EVERY_RUN_STATUS))}
          </p>
          <h2>{t('digits.open.claim')}</h2>
          <p>{t('digits.open.text')}</p>
          {job.value === undefined ? (
            <p>{t('digits.open.first')}</p>
          ) : (
            <div className="field digit-search">
              <label htmlFor={runId}>{t('digits.open.ask')}</label>
              <input
                id={runId}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                maxLength={MAX_RUN_LENGTH}
                value={run}
                onChange={(e) => setRun(e.target.value.replace(/\D/g, ''))}
              />
            </div>
          )}
          {runner}
          <p className="muted">
            <SourceLink source={EVERY_RUN_STATUS.source} />
          </p>
          <p className="muted">
            {t('digits.open.need')} <SourceLink source={DIGIT_SOURCES.jpl} />
          </p>
        </>
      ),
      figure: (
        <>
          {job.value !== undefined && found !== undefined && (
            <DigitWindow value={job.value} at={found} length={run.length} />
          )}
          <figcaption role="status" data-testid="found">
            {job.value === undefined || run === ''
              ? t('digits.open.idle')
              : found === undefined
                ? t('digits.open.absent', { run, count: decimalsOf(job.value) })
                : t('digits.open.found', { run, at: found })}
          </figcaption>
        </>
      ),
    },
  };

  return (
    <LabParts
      parts={DIGIT_PARTS}
      part={part}
      labelOf={(p) => t(`digits.part.${p}`)}
      onChange={setPart}
      panel={views[part].panel}
      figure={views[part].figure}
    />
  );
}
