import { useEffect, useMemo, useState } from 'react';
import {
  HASHING_CHALLENGE,
  exploreAvalanche,
  ROUNDS,
  tweakOneCharacter,
  verifyAgainstPlatform,
  type VerificationStatus,
} from '@application/index';
import { useSharedParams, useShareSnapshot } from '../../share/SharedState';
import { useDependencies } from '../../app/dependencies';
import { ChallengeCard } from '../../checkpoints/ChallengeCard';
import { DiffusionChart } from '../../components/DiffusionChart';
import BitGridScene from '../../scenes/BitGridScene';
import { StepStatePanel } from '../../stepper/StepStatePanel';
import { StepThrough } from '../../stepper/StepThrough';
import { formatSha256Value, stepLabel } from '../../stepper/stepLabels';
import { useStepper } from '../../stepper/useStepper';
import { useI18n } from '../../i18n';

/** Slider position after the 64 rounds: the final digest (with feed-forward). */
const FINAL = ROUNDS + 1;
const WORD_BYTES = 4;

/** Indices of the block's 16 words that the current step reads. */
function readWords(highlight: readonly { start: number; end: number }[], blockOffset: number) {
  const words = new Set<number>();
  for (const { start, end } of highlight)
    for (let byte = start; byte < end; byte += WORD_BYTES)
      words.add(Math.floor((byte - blockOffset) / WORD_BYTES));
  return words;
}

function HexDiff({ hex, other }: { hex: string; other: string }) {
  return (
    <code className="hex">
      {[...hex].map((c, i) => (
        <span key={i} className={c === other[i] ? undefined : 'hex-diff'}>
          {c}
        </span>
      ))}
    </code>
  );
}

const VERIFY_TEXT: Record<VerificationStatus, string> = {
  match: '✓ Brauzeriň WebCrypto SHA-256-sy bilen gabat gelýär',
  mismatch: '✗ WebCrypto bilen gabat gelmeýär',
  unavailable: 'WebCrypto elýeterli däl (HTTPS gerek)',
};

export default function HashingLab() {
  const shared = useSharedParams();
  const { hashVerifier } = useDependencies();
  const { translate } = useI18n();
  const [a, setA] = useState(() => shared.get('a', 'Salam, blokçeýn!'));
  const [b, setB] = useState(() => shared.get('b', 'Salam, blokçeýn?'));
  const stepper = useStepper(FINAL + 1, { initial: shared.step ?? 'last' });
  const round = stepper.index;
  useShareSnapshot({ a, b }, round);
  const [verified, setVerified] = useState<{ digest: string; status: VerificationStatus } | null>(
    null,
  );

  const view = useMemo(() => exploreAvalanche(a, b), [a, b]);
  const digestA = view.ok ? view.value.digestA : '';

  useEffect(() => {
    if (!digestA) return;
    let cancelled = false;
    void verifyAgainstPlatform(hashVerifier, a, digestA).then((status) => {
      if (!cancelled) setVerified({ digest: digestA, status });
    });
    return () => {
      cancelled = true;
    };
  }, [hashVerifier, a, digestA]);

  if (!view.ok)
    return (
      <p className="error" role="alert">
        {view.error}
      </p>
    );
  const v = view.value;
  const snapshot = round < FINAL ? v.rounds[round] : undefined;
  const bits = snapshot ? snapshot.bitsA : v.digestBitsA;
  const other = snapshot ? snapshot.bitsB : v.digestBitsB;
  const changed = bits.map((bit, i) => bit !== other[i]);
  const differing = changed.filter(Boolean).length;
  const status = verified?.digest === v.digestA ? verified.status : undefined;
  const step = v.walkthroughA[round];
  const read = readWords(step?.highlight ?? [], v.blockOffsetA);

  return (
    <div className="lab-layout">
      <aside className="lab-panel">
        <label className="field">
          <span>Habar A</span>
          <input value={a} onChange={(e) => setA(e.target.value)} />
        </label>
        <label className="field">
          <span>Habar B</span>
          <input value={b} onChange={(e) => setB(e.target.value)} />
        </label>
        <button className="tab" onClick={() => setB(tweakOneCharacter(a))}>
          B = A, ýöne soňky harpy üýtgedilen
        </button>

        <div>
          <p className="muted">SHA-256(A)</p>
          <HexDiff hex={v.digestA} other={v.digestB} />
          <p className="muted">SHA-256(B)</p>
          <HexDiff hex={v.digestB} other={v.digestA} />
          {status && (
            <p className={status === 'match' ? 'verify ok' : 'verify'} data-testid="verify">
              {VERIFY_TEXT[status]}
            </p>
          )}
        </div>

        <p className="formula" data-testid="result">
          {v.distance} / 256 bit üýtgedi ({v.percent}%)
        </p>
        <ChallengeCard
          lab="hashing"
          challenge={HASHING_CHALLENGE}
          state={{ a, b, distance: v.distance }}
        />

        <StepThrough
          stepper={stepper}
          scrubLabel="Raund"
          caption={
            round < FINAL ? (
              <>
                Raund <strong>{round}</strong> / {ROUNDS}: işçi ýagdaý a…h · {differing} bit
                tapawutly
              </>
            ) : (
              <>
                <strong>Netije: hash (digest)</strong> · {differing} bit tapawutly
              </>
            )
          }
          announcement={stepLabel(translate, step)}
        />
        <details className="why" open>
          <summary>A habaryň registrleri (soňky blok)</summary>
          <StepStatePanel
            step={step}
            previous={v.walkthroughA[round - 1]}
            hide={['block', 't']}
            format={formatSha256Value}
            label="SHA-256 registrleri"
          />
          <p className="muted">Bu ädimde okalýan habar sözleri W[0…15]:</p>
          <div className="words" data-testid="block-words">
            {v.blockWordsA.map((w, i) => (
              <span key={i} className={read.has(i) ? 'is-read' : undefined}>
                {w}
              </span>
            ))}
          </div>
        </details>

        {v.comparableRounds ? (
          <DiffusionChart
            distances={v.rounds.map((r) => r.distance)}
            current={Math.min(round, ROUNDS)}
          />
        ) : (
          <p className="notice">
            Habarlaryň blok sany dürli ({v.blocksA} we {v.blocksB}), şonuň üçin raundlary deňeşdirip
            bolmaýar. Netijä serediň.
          </p>
        )}

        <details className="why">
          <summary>Blokçeýnde näme üçin gerek?</summary>
          <p>
            Bitcoin-de bloklar biri-birine SHA-256 bilen baglanýar. Bir harp üýtgese, hash-yň
            takmynan ýarysy üýtgeýär. Şonuň üçin köne bloky üýtgetmek bilen zynjyryň dowamy derrew
            döwülýär. Mining hem SHA-256-a esaslanýar.
          </p>
        </details>
      </aside>

      <div className="lab-canvas" aria-label="256 bitiň 3D gözenegi">
        <BitGridScene bits={bits} changed={changed} />
        <p className="canvas-legend">
          <span className="swatch one" /> 1 bit <span className="swatch zero" /> 0 bit{' '}
          <span className="swatch diff" /> B-den tapawutly
        </p>
      </div>
    </div>
  );
}
