import { useEffect, useMemo, useState } from 'react';
import {
  exploreAvalanche,
  ROUNDS,
  tweakOneCharacter,
  verifyAgainstPlatform,
  type VerificationStatus,
} from '@application/index';
import { useDependencies } from '../../app/dependencies';
import { DiffusionChart } from '../../components/DiffusionChart';
import BitGridScene from '../../scenes/BitGridScene';

/** Slider position after the 64 rounds: the final digest (with feed-forward). */
const FINAL = ROUNDS + 1;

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
  const { hashVerifier } = useDependencies();
  const [a, setA] = useState('Salam, blokçeýn!');
  const [b, setB] = useState('Salam, blokçeýn?');
  const [round, setRound] = useState(FINAL);
  const [playing, setPlaying] = useState(false);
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

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setRound((r) => {
        if (r >= FINAL) {
          setPlaying(false);
          return r;
        }
        return r + 1;
      });
    }, 120);
    return () => clearInterval(id);
  }, [playing]);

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

        <label className="field">
          <span>
            {round < FINAL ? (
              <>
                Raund <strong>{round}</strong> / {ROUNDS}: işçi ýagdaý a…h
              </>
            ) : (
              <strong>Netije: hash (digest)</strong>
            )}
          </span>
          <input
            type="range"
            min={0}
            max={FINAL}
            value={round}
            aria-label="Raund"
            onChange={(e) => {
              setPlaying(false);
              setRound(Number(e.target.value));
            }}
          />
        </label>
        <div className="stepper">
          <button
            onClick={() => {
              if (round >= FINAL) setRound(0);
              setPlaying((p) => !p);
            }}
          >
            {playing ? '❚❚ Sakla' : '▶ Raundlary oýnat'}
          </button>
          <span className="muted">{differing} bit tapawutly</span>
        </div>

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
