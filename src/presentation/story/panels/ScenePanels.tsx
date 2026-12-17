import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  decodeGenesisHeadline,
  GENESIS,
  type GenesisField,
  type MiningProgress,
  type MiningReach,
} from '@application/index';
import { useI18n } from '../../i18n';
import { fieldColor } from '../../scenes/fieldColors';
import type { MiningStatus, Witness } from '../useGenesisMining';

interface ActionProps {
  readonly done: boolean;
  readonly onDone: () => void;
}

/** The one thing to do in a scene. Once done it reads as done, and stays usable for Next. */
function ActionButton({
  done,
  onDone,
  label,
  doneLabel,
}: ActionProps & { label: string; doneLabel: string }) {
  return (
    <button type="button" className="story-action" disabled={done} onClick={onDone}>
      {done ? `✓ ${doneLabel}` : label}
    </button>
  );
}

export function LetterPanel(props: ActionProps) {
  const { t } = useI18n();
  return (
    <>
      <ActionButton
        {...props}
        label={t('story.genesis.letter.action')}
        doneLabel={t('story.genesis.letter.done')}
      />
      <p className="story-note">{t('story.unknownSatoshi')}</p>
    </>
  );
}

export function HeadlinePanel(props: ActionProps) {
  const { t, language } = useI18n();
  const decoded = decodeGenesisHeadline();
  return (
    <>
      <ActionButton
        {...props}
        label={t('story.genesis.headline.action')}
        doneLabel={t('story.genesis.headline.done')}
      />
      {props.done && (
        <div className="story-reveal">
          <ol className="story-pushes" aria-label="scriptSig">
            {decoded.pushes.map((p, i) => (
              <li key={i}>
                <code className="hex">{p.opcode.toString(16).padStart(2, '0')}</code>
                <code className="hex story-bytes">{p.text ? `${p.hex.slice(0, 16)}…` : p.hex}</code>
              </li>
            ))}
          </ol>
          <blockquote className="story-headline" lang="en">
            {decoded.headline}
          </blockquote>
          {language !== 'en' && (
            <p className="story-note">{t('story.genesis.headline.translation')}</p>
          )}
          <p className="story-callout">
            {t('story.genesis.headline.notMoney')}{' '}
            <Link to="/story/new-coins?scene=coinbase">
              {t('story.genesis.headline.notMoneyLink')}
            </Link>
          </p>
        </div>
      )}
    </>
  );
}

export function AssemblePanel(props: ActionProps & { fields: readonly GenesisField[] }) {
  const { t } = useI18n();
  return (
    <>
      <ActionButton
        {...props}
        label={t('story.genesis.assemble.action')}
        doneLabel={t('story.genesis.assemble.done')}
      />
      <ol className="story-fields">
        {props.fields.map((f, i) => (
          <li key={f.key} style={{ ['--field' as string]: fieldColor(i) }}>
            <span className="story-swatch" aria-hidden="true" />
            <span>{t(`story.field.${f.key}`)}</span>
            <span className="muted">{t('story.field.bytes', { count: f.end - f.start })}</span>
            <code className="hex">{f.hex.length > 16 ? `${f.hex.slice(0, 16)}…` : f.hex}</code>
          </li>
        ))}
      </ol>
    </>
  );
}

const REACHES: readonly { id: MiningReach; key: 'near' | 'mid' | 'all' }[] = [
  { id: 1_000_000, key: 'near' },
  { id: 50_000_000, key: 'mid' },
  { id: 'all', key: 'all' },
];

type Guess = 'thousand' | 'million' | 'billions';

export function MinePanel({
  status,
  progress,
  parallelism,
  onStart,
  onStop,
}: {
  status: MiningStatus;
  progress: MiningProgress | undefined;
  parallelism: number;
  onStart: (reach: MiningReach) => void;
  onStop: () => void;
}) {
  const { t, formatNumber } = useI18n();
  const [guess, setGuess] = useState<Guess>();
  const [reach, setReach] = useState<MiningReach>(1_000_000);
  const span = reach === 'all' ? GENESIS.nonce + 1 : reach + 1;
  const seconds =
    progress && progress.hashrate > 0 ? Math.ceil(span / progress.hashrate) : undefined;
  const running = status === 'running';

  return (
    <>
      {!guess && (
        <fieldset className="story-predict">
          <legend>{t('story.genesis.mine.predict')}</legend>
          {(['thousand', 'million', 'billions'] as const).map((g) => (
            <label key={g}>
              <input
                type="radio"
                name="genesis-guess"
                checked={guess === g}
                onChange={() => setGuess(g)}
              />
              {t(`story.genesis.mine.choice.${g}`)}
            </label>
          ))}
        </fieldset>
      )}
      {guess && (
        <p
          className={guess === 'billions' ? 'story-verdict is-right' : 'story-verdict'}
          role="status"
        >
          {t(guess === 'billions' ? 'story.genesis.mine.right' : 'story.genesis.mine.wrong')}
        </p>
      )}

      <fieldset className="story-reach" disabled={running}>
        <legend>{t('story.genesis.mine.reach')}</legend>
        {REACHES.map((r) => (
          <label key={r.key}>
            <input
              type="radio"
              name="genesis-reach"
              checked={reach === r.id}
              onChange={() => setReach(r.id)}
            />
            {t(`story.genesis.mine.reach.${r.key}`)}
          </label>
        ))}
        {seconds !== undefined && (
          <p className="story-note">{t('story.genesis.mine.estimate', { seconds })}</p>
        )}
      </fieldset>

      <div className="story-row">
        <button
          type="button"
          className="story-action"
          disabled={status === 'found'}
          onClick={() => (running ? onStop() : onStart(reach))}
        >
          {status === 'found'
            ? `✓ ${t('story.genesis.mine.done')}`
            : t(running ? 'story.genesis.mine.stop' : 'story.genesis.mine.action')}
        </button>
        <span className="story-note">
          {t('story.genesis.mine.workers', { workers: parallelism })}
        </span>
      </div>
      {status === 'failed' && (
        <p className="error" role="alert">
          {t('compute.failed')}
        </p>
      )}

      {progress && (
        <dl className="story-stats" aria-live="off">
          <div>
            <dt>{t('story.genesis.mine.tried')}</dt>
            <dd>{formatNumber(progress.tried)}</dd>
          </div>
          <div>
            <dt>{t('story.genesis.mine.rate')}</dt>
            <dd>{t('story.genesis.mine.rateValue', { rate: Math.round(progress.hashrate) })}</dd>
          </div>
          <div>
            <dt>{t('story.genesis.mine.best')}</dt>
            <dd>{t('story.genesis.mine.bestValue', { bits: progress.bestZeroBits })}</dd>
          </div>
        </dl>
      )}
    </>
  );
}

export function WitnessPanel({ witness }: { witness: Witness | undefined }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  if (!witness) return <p className="story-note">{t('story.genesis.witness.notYet')}</p>;
  const seconds = Math.round(witness.seconds * 10) / 10;
  const stats = t('story.genesis.witness.stats', { tried: witness.tried, seconds });
  const text = [
    t('story.genesis.witness.card'),
    t('story.genesis.witness.block'),
    `${t('story.genesis.witness.hash')}: ${witness.hash}`,
    stats,
  ].join('\n');

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <article className="story-card" aria-labelledby="witness-title">
      <h3 id="witness-title">{t('story.genesis.witness.card')}</h3>
      <p>{t('story.genesis.witness.block')}</p>
      <p className="muted">{t('story.genesis.witness.hash')}</p>
      <code className="hex story-hash">{witness.hash}</code>
      <p className="muted">{stats}</p>
      {witness.nonce !== GENESIS.nonce && (
        <p className="story-note">{t('story.genesis.witness.other', { nonce: witness.nonce })}</p>
      )}
      <button type="button" className="story-action" onClick={() => void copy()}>
        {copied ? `✓ ${t('story.genesis.witness.copied')}` : t('story.genesis.witness.copy')}
      </button>
      <Link className="story-next-chapter" to="/story/new-coins">
        {t('story.genesis.witness.next')}
      </Link>
    </article>
  );
}
