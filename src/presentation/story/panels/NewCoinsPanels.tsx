import { Link } from 'react-router-dom';
import {
  CHEAT_CLAIMS,
  COIN_PARTS,
  COIN_SOURCE,
  LEARNER_NODE,
  MAX_SUPPLY_SAT,
  message,
  QUIZ,
  quizScore,
  STORY_NODES,
  SUBSIDY_ERAS,
  type BlockBroadcast,
  type CoinbaseStory,
  type CoinPart,
  type QuizId,
} from '@application/index';
import { useI18n } from '../../i18n';
import { formatBtc } from '../btc';

const SHORT = 20;
const short = (hex: string) => (hex.length > SHORT ? `${hex.slice(0, SHORT)}…` : hex);
/** `input[0].scriptSig` → `scriptSig`: the words do not depend on the index. */
const fieldName = (key: string) => key.replace(/^(input|output)\[\d+\]\./, '');
const FIELD_ROLE: Readonly<Record<string, string>> = {
  'input[0].scriptSig': 'is-note',
  'output[0].value': 'is-coin',
};

export function CoinbasePanel({
  story,
  guess,
  onGuess,
}: {
  story: CoinbaseStory;
  guess: CoinPart | undefined;
  onGuess: (part: CoinPart) => void;
}) {
  const { t, translate } = useI18n();
  return (
    <>
      <fieldset className="story-predict">
        <legend>{t('story.new-coins.coinbase.ask')}</legend>
        {COIN_PARTS.map((p) => (
          <label key={p}>
            <input
              type="radio"
              name="coin-part"
              checked={guess === p}
              onChange={() => onGuess(p)}
            />
            {t(`story.new-coins.coinbase.part.${p}`)}
          </label>
        ))}
      </fieldset>
      {guess && (
        <>
          <p
            className={guess === COIN_SOURCE ? 'story-verdict is-right' : 'story-verdict'}
            role="status"
          >
            {t(`story.new-coins.coinbase.verdict.${guess}`)}
          </p>
          <ol className="story-txmap" aria-label={t('story.new-coins.coinbase.map')}>
            {story.tx.fields.map((f) => (
              <li key={f.key} className={FIELD_ROLE[f.key]}>
                <span>{translate(message(`story.tx.${fieldName(f.key)}`))}</span>
                <span className="muted">{t('story.field.bytes', { count: f.end - f.start })}</span>
                <code className="hex">{short(f.hex)}</code>
              </li>
            ))}
          </ol>
        </>
      )}
    </>
  );
}

const percentOfCap = (sat: bigint) => Number((sat * 1_000_000n) / MAX_SUPPLY_SAT) / 10_000;

export function RulePanel({ era, onEra }: { era: number; onEra: (era: number) => void }) {
  const { t, formatNumber } = useI18n();
  const e = SUBSIDY_ERAS[era] ?? SUBSIDY_ERAS[0];
  if (!e) return null;
  const subsidy = formatBtc(e.subsidySat, formatNumber);
  return (
    <>
      <label className="story-slider">
        <span>{t('story.new-coins.rule.slider', { era })}</span>
        <input
          type="range"
          min={0}
          max={SUBSIDY_ERAS.length - 1}
          step={1}
          value={era}
          aria-valuetext={t('story.new-coins.rule.valueText', { era, subsidy })}
          onChange={(ev) => onEra(Number(ev.target.value))}
        />
      </label>
      <dl className="story-stats">
        <div>
          <dt>{t('story.new-coins.rule.from')}</dt>
          <dd>{formatNumber(e.firstHeight)}</dd>
        </div>
        <div>
          <dt>{t('story.new-coins.rule.subsidy')}</dt>
          <dd>{t('story.btc', { value: subsidy })}</dd>
        </div>
        <div>
          <dt>{t('story.new-coins.rule.supply')}</dt>
          <dd>{t('story.btc', { value: formatBtc(e.supplySat, formatNumber) })}</dd>
        </div>
        <div>
          <dt>{t('story.new-coins.rule.share')}</dt>
          <dd>
            {t('story.new-coins.rule.percent', { value: formatNumber(percentOfCap(e.supplySat)) })}
          </dd>
        </div>
      </dl>
      {e.subsidySat === 0n && <p className="story-callout">{t('story.new-coins.rule.end')}</p>}
    </>
  );
}

function BroadcastResult({ broadcast }: { broadcast: BlockBroadcast }) {
  const { t } = useI18n();
  const reached = broadcast.deliveries.length;
  if (broadcast.check.ok)
    return (
      <p className="story-verdict is-right" role="status">
        {t('story.new-coins.result.accepted', { reached, behind: broadcast.behind.length })}
      </p>
    );
  return (
    <div role="status">
      <p className="story-verdict">{t('story.new-coins.result.rejected', { reached })}</p>
      <code className="story-error">
        {`bad-cb-amount: coinbase pays too much (actual=${broadcast.paidSat} vs limit=${broadcast.check.limitSat})`}
      </code>
    </div>
  );
}

export function CheatPanel({
  claim,
  onClaim,
  onSend,
  broadcast,
}: {
  claim: number;
  onClaim: (index: number) => void;
  onSend: () => void;
  broadcast: BlockBroadcast | undefined;
}) {
  const { t, formatNumber } = useI18n();
  const notes = ['honest', 'oneSat', 'double', 'all'] as const;
  return (
    <>
      <fieldset className="story-predict">
        <legend>{t('story.new-coins.cheat.ask')}</legend>
        {CHEAT_CLAIMS.map((sat, i) => (
          <label key={sat.toString()}>
            <input type="radio" name="claim" checked={claim === i} onChange={() => onClaim(i)} />
            {t('story.btc', { value: formatBtc(sat, formatNumber) })}
            <span className="muted"> · {t(`story.new-coins.cheat.note.${notes[i] ?? 'all'}`)}</span>
          </label>
        ))}
      </fieldset>
      <button type="button" className="story-action" onClick={onSend}>
        {t('story.new-coins.cheat.send')}
      </button>
      {broadcast && <BroadcastResult broadcast={broadcast} />}
    </>
  );
}

export function NetworkPanel({
  offline,
  onToggle,
  onReset,
  onSend,
  broadcast,
}: {
  offline: ReadonlySet<number>;
  onToggle: (node: number) => void;
  onReset: () => void;
  onSend: () => void;
  broadcast: BlockBroadcast | undefined;
}) {
  const { t } = useI18n();
  const others = Array.from({ length: STORY_NODES }, (_, n) => n).filter((n) => n !== LEARNER_NODE);
  return (
    <>
      <fieldset className="story-nodes">
        <legend>{t('story.new-coins.network.nodes')}</legend>
        {others.map((n) => (
          <label key={n}>
            <input type="checkbox" checked={!offline.has(n)} onChange={() => onToggle(n)} />
            <span>{n + 1}</span>
          </label>
        ))}
      </fieldset>
      <div className="story-row">
        <button type="button" className="story-action" onClick={onSend}>
          {t('story.new-coins.network.send')}
        </button>
        <button type="button" className="story-link-button" onClick={onReset}>
          {t('story.new-coins.network.reset')}
        </button>
      </div>
      <p className="story-note">{t('story.new-coins.network.offline', { count: offline.size })}</p>
      {broadcast && <BroadcastResult broadcast={broadcast} />}
      {broadcast && broadcast.behind.length > 0 && (
        <p className="story-callout">{t('story.new-coins.network.behind')}</p>
      )}
    </>
  );
}

export function RecapPanel({
  answers,
  onAnswer,
}: {
  answers: Partial<Record<QuizId, string>>;
  onAnswer: (id: QuizId, option: string) => void;
}) {
  const { t, translate } = useI18n();
  const answered = QUIZ.every((q) => answers[q.id] !== undefined);
  return (
    <>
      {QUIZ.map((q) => {
        const chosen = answers[q.id];
        return (
          <fieldset key={q.id} className="story-predict">
            <legend>{t(`story.new-coins.quiz.${q.id}.ask`)}</legend>
            {q.options.map((o) => (
              <label key={o}>
                <input
                  type="radio"
                  name={`quiz-${q.id}`}
                  checked={chosen === o}
                  onChange={() => onAnswer(q.id, o)}
                />
                {translate(message(`story.new-coins.quiz.${q.id}.${o}`))}
              </label>
            ))}
            {chosen && (
              <p
                className={chosen === q.answer ? 'story-verdict is-right' : 'story-verdict'}
                role="status"
              >
                {t(
                  chosen === q.answer ? 'story.new-coins.quiz.right' : 'story.new-coins.quiz.wrong',
                )}{' '}
                {t(`story.new-coins.quiz.${q.id}.why`)}
              </p>
            )}
          </fieldset>
        );
      })}
      {answered && (
        <p className="story-callout" role="status">
          {t('story.new-coins.quiz.score', { score: quizScore(answers), total: QUIZ.length })}
        </p>
      )}
      <p className="story-note">
        {t('story.new-coins.next')} <Link to="/">{t('story.home')}</Link>
      </p>
    </>
  );
}
