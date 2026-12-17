import { lazy, Suspense, useMemo, useState, type ReactNode } from 'react';
import {
  circleOn,
  describeStatus,
  inscribedRatio,
  isRightGuess,
  MAX_REACH,
  MAX_SIZE,
  MAX_SQUASH,
  measureShape,
  MIN_REACH,
  MIN_SIZE,
  MIN_SQUASH,
  OTHER_SHAPES,
  PI_PARTS,
  PI_PROOF,
  PI_SOURCES,
  PI_STATUS,
  RATIO_GUESSES,
  SURFACES,
  type Measurement,
  type PiPart,
  type RatioGuess,
  type Shape,
  type Source,
  type Surface,
} from '@application/index';
import { useI18n } from '../../i18n';
import { NEW_PROOF, ProofBuilder } from '../../proof/ProofBuilder';
import { useSharedParams, useShareSnapshot } from '../../share/SharedState';
import { PolygonPicture, RopePicture } from './PiPictures';

/** The only 3D part is the last one, so three.js loads when it is opened. */
const SurfaceCircleScene = lazy(() => import('../../scenes/SurfaceCircleScene'));

/**
 * Doubling a hexagon this often gives 1,536 sides and 3.141590. More would round
 * to 3.141593, the same as π, though the polygon never gets there.
 */
const MAX_DOUBLINGS = 8;
const PROOF_DOUBLINGS = 1;

function Slider({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}

function Choices<T extends string>({
  legend,
  name,
  options,
  value,
  labelOf,
  onChange,
}: {
  legend: string;
  name: string;
  options: readonly T[];
  value: T | undefined;
  labelOf: (option: T) => string;
  onChange: (option: T) => void;
}) {
  return (
    <fieldset className="choices">
      <legend>{legend}</legend>
      {options.map((option) => (
        <label key={option}>
          <input
            type="radio"
            name={name}
            checked={value === option}
            onChange={() => onChange(option)}
          />
          {labelOf(option)}
        </label>
      ))}
    </fieldset>
  );
}

const SourceLink = ({ source }: { source: Source }) => (
  <a href={source.url} target="_blank" rel="noreferrer">
    {source.label}
  </a>
);

/** The three numbers the whole lab is about, next to the picture they belong to. */
function Readout({
  around,
  across,
  acrossLabel,
  ratio,
  unit = (value) => value,
}: {
  around: number;
  across: number;
  acrossLabel: string;
  ratio: number;
  unit?: (value: string) => string;
}) {
  const { t, formatDecimal } = useI18n();
  return (
    <dl className="readout">
      <div>
        <dt>{t('pi.read.perimeter')}</dt>
        <dd>{unit(formatDecimal(around, 2))}</dd>
      </div>
      <div>
        <dt>{acrossLabel}</dt>
        <dd>{unit(formatDecimal(across, 2))}</dd>
      </div>
      <div className="is-main">
        <dt>{t('pi.read.ratio')}</dt>
        <dd data-testid="ratio">{formatDecimal(ratio, 4)}</dd>
      </div>
    </dl>
  );
}

function MeasuredShape({ shape, isCircle }: { shape: Measurement; isCircle: boolean }) {
  const { t } = useI18n();
  return (
    <>
      <RopePicture shape={shape} showRope />
      <Readout
        around={shape.perimeter}
        across={shape.widest.length}
        acrossLabel={t(isCircle ? 'pi.read.diameter' : 'pi.read.width')}
        ratio={shape.ratio}
        unit={(value) => t('pi.cm', { value })}
      />
    </>
  );
}

/**
 * Why is π constant? Guess, scale, try to break it, read the theorem, build its
 * proof, then drop a condition. Only the last part is 3D: a sphere needs it.
 */
export default function PiLab() {
  const { t, translate, formatDecimal } = useI18n();
  const shared = useSharedParams();
  const [part, setPart] = useState<PiPart>(() => shared.get('part', 'predict') as PiPart);
  const [guess, setGuess] = useState<RatioGuess>();
  const [scaled, setScaled] = useState(false);
  const [size, setSize] = useState(() => shared.get('size', 5));
  const [shape, setShape] = useState(() => shared.get('shape', 'square') as Shape);
  const [squash, setSquash] = useState(() => shared.get('squash', 50));
  const [doublings, setDoublings] = useState(0);
  const [draft, setDraft] = useState(NEW_PROOF);
  const [surface, setSurface] = useState(() => shared.get('surface', 'plane') as Surface);
  const [reach, setReach] = useState(() => shared.get('reach', 30));
  useShareSnapshot({ part, size, shape, squash, surface, reach });

  const circle = useMemo(() => measureShape('circle', size), [size]);
  const other = useMemo(
    () => measureShape(shape, size, shape === 'ellipse' ? squash : 100),
    [shape, size, squash],
  );
  const polygon = inscribedRatio(doublings);
  const onSurface = circleOn(surface, reach);

  const sizeSlider = (key: 'pi.size' | 'pi.width') => (
    <Slider
      label={t(key, { size })}
      value={size}
      min={MIN_SIZE}
      max={MAX_SIZE}
      onChange={(next) => {
        setSize(next);
        setScaled(true);
      }}
    />
  );

  const views: Record<PiPart, { panel: ReactNode; figure: ReactNode }> = {
    predict: {
      panel: (
        <>
          <p className="muted">{t('pi.predict.note')}</p>
          <Choices
            legend={t('pi.predict.ask')}
            name="pi-guess"
            options={RATIO_GUESSES}
            value={guess}
            labelOf={(g) => t(`pi.predict.${g}`)}
            onChange={setGuess}
          />
        </>
      ),
      figure: (
        <>
          <RopePicture shape={circle} showRope={false} />
          <figcaption>{t('pi.predict.caption')}</figcaption>
        </>
      ),
    },
    scale: {
      panel: (
        <>
          <h2>{t('pi.scale.title')}</h2>
          {sizeSlider('pi.size')}
          <p>{t('pi.scale.text')}</p>
          <p role="status" className={guess && isRightGuess(guess) ? 'is-right' : undefined}>
            {scaled && guess && t(isRightGuess(guess) ? 'pi.scale.right' : 'pi.scale.wrong')}
          </p>
          <p className="muted">{t('pi.scale.measured')}</p>
        </>
      ),
      figure: <MeasuredShape shape={circle} isCircle />,
    },
    break: {
      panel: (
        <>
          <h2>{t('pi.break.claim')}</h2>
          <Choices
            legend={t('pi.break.shapes')}
            name="pi-shape"
            options={OTHER_SHAPES}
            value={shape}
            labelOf={(s) => t(`pi.shape.${s}`)}
            onChange={setShape}
          />
          {sizeSlider('pi.width')}
          {shape === 'ellipse' && (
            <Slider
              label={t('pi.squash', { percent: squash })}
              value={squash}
              min={MIN_SQUASH}
              max={MAX_SQUASH}
              onChange={setSquash}
            />
          )}
          <p role="status" className={other.isPi ? 'is-right' : undefined}>
            {shape !== 'circle' && t(`pi.break.${shape}`)}
          </p>
          {other.isPi && (
            <p className="muted">
              <SourceLink source={PI_SOURCES.reuleaux} />
            </p>
          )}
        </>
      ),
      figure: <MeasuredShape shape={other} isCircle={false} />,
    },
    theorem: {
      panel: (
        <>
          <p className={`claim-status is-${PI_STATUS.kind}`}>
            {translate(describeStatus(PI_STATUS))}
          </p>
          <h2>{t('pi.theorem.statement')}</h2>
          <p>{t('pi.theorem.definition')}</p>
          <div className="stepper">
            <button
              type="button"
              disabled={doublings === 0}
              onClick={() => setDoublings(doublings - 1)}
            >
              {t('pi.theorem.fewer')}
            </button>
            <button
              type="button"
              disabled={doublings === MAX_DOUBLINGS}
              onClick={() => setDoublings(doublings + 1)}
            >
              {t('pi.theorem.more')}
            </button>
          </div>
          <p className="muted">
            {t('pi.theorem.sources')}{' '}
            <SourceLink
              source={PI_STATUS.kind === 'proved' ? PI_STATUS.source : PI_SOURCES.length}
            />
            {'; '}
            <SourceLink source={PI_SOURCES.length} />
          </p>
        </>
      ),
      figure: (
        <>
          <PolygonPicture sides={polygon.sides} />
          <figcaption aria-live="polite">
            {t('pi.theorem.sides', { sides: polygon.sides })}
            <br />
            <strong data-testid="ratio">
              {t('pi.theorem.ratio', { ratio: formatDecimal(polygon.ratio, 6) })}
            </strong>
          </figcaption>
        </>
      ),
    },
    proof: {
      panel: (
        <>
          <h2>{t('pi.proof.title')}</h2>
          <p>{t('pi.proof.intro')}</p>
          <ProofBuilder proof={PI_PROOF} draft={draft} onChange={setDraft} />
        </>
      ),
      figure: (
        <>
          <PolygonPicture sides={inscribedRatio(PROOF_DOUBLINGS).sides} pair />
          <figcaption>
            {t('pi.proof.caption', {
              ratio: formatDecimal(inscribedRatio(PROOF_DOUBLINGS).ratio, 4),
            })}
          </figcaption>
        </>
      ),
    },
    surface: {
      panel: (
        <>
          <h2>{t('pi.surface.title')}</h2>
          <p>{t('pi.surface.text')}</p>
          <Choices
            legend={t('pi.surface.choose')}
            name="pi-surface"
            options={SURFACES}
            value={surface}
            labelOf={(s) => t(`pi.surface.${s}`)}
            onChange={setSurface}
          />
          <Slider
            label={t(surface === 'plane' ? 'pi.surface.radius' : 'pi.surface.reach', {
              radius: formatDecimal(onSurface.radius, 2),
              degrees: reach,
            })}
            value={reach}
            min={MIN_REACH}
            max={MAX_REACH}
            onChange={setReach}
          />
          <p role="status">
            {t(surface === 'plane' ? 'pi.surface.planeNote' : 'pi.surface.sphereNote')}
          </p>
          {surface === 'sphere' && (
            <p className="muted">
              <SourceLink source={PI_SOURCES.sphere} />
            </p>
          )}
        </>
      ),
      figure: (
        <>
          <div
            className="surface-scene"
            role="img"
            aria-label={t('pi.surface.scene', {
              radius: formatDecimal(onSurface.radius, 2),
              surface: t(`pi.surface.${surface}`),
            })}
          >
            <Suspense fallback={null}>
              <SurfaceCircleScene surface={surface} reach={reach} />
            </Suspense>
          </div>
          <Readout
            around={onSurface.circumference}
            across={2 * onSurface.radius}
            acrossLabel={t('pi.read.diameter')}
            ratio={onSurface.ratio}
          />
          <figcaption className="muted">
            {t('pi.surface.legend')} {surface === 'sphere' && t('pi.surface.unit')}
          </figcaption>
        </>
      ),
    },
  };

  const index = PI_PARTS.indexOf(part);
  const next = PI_PARTS[index + 1];
  return (
    <div className="lab-layout">
      <div className="lab-panel pi-panel">
        <nav className="tabs" aria-label={t('pi.parts')}>
          {PI_PARTS.map((p, i) => (
            <button
              key={p}
              type="button"
              className={p === part ? 'tab is-active' : 'tab'}
              aria-current={p === part ? 'step' : undefined}
              onClick={() => setPart(p)}
            >
              {i + 1}. {t(`pi.part.${p}`)}
            </button>
          ))}
        </nav>
        {views[part].panel}
        {next && (
          <div className="stepper">
            <button type="button" className="complete" onClick={() => setPart(next)}>
              {t('pi.next')}
            </button>
          </div>
        )}
      </div>
      <figure className="lab-figure">{views[part].figure}</figure>
    </div>
  );
}
