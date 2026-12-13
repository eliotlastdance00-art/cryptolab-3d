import { useState } from 'react';
import {
  CLOCK_MAX,
  CLOCK_MIN,
  explainInverse,
  exploreInverses,
  explorePower,
  exploreReduction,
} from '@application/index';
import { useSharedParams, useShareSnapshot } from '../../share/SharedState';
import ClockScene, { type ClockSceneProps } from '../../scenes/ClockScene';

type Mode = 'reduce' | 'power' | 'inverse';

const MODES: readonly { id: Mode; label: string }[] = [
  { id: 'reduce', label: 'a mod n' },
  { id: 'power', label: 'bᵉ mod n' },
  { id: 'inverse', label: 'a⁻¹ mod n' },
];

const toInt = (raw: string) => (raw.trim() === '' ? Number.NaN : Number(raw));

function NumberField(props: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="field">
      <span>{props.label}</span>
      <input
        inputMode="numeric"
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
      />
    </label>
  );
}

function ErrorText({ message }: { message: string }) {
  return (
    <p className="error" role="alert">
      {message}
    </p>
  );
}

export default function ModularArithmeticLab() {
  const shared = useSharedParams();
  const [mode, setMode] = useState<Mode>(() => shared.get('mode', 'reduce') as Mode);
  const [n, setN] = useState(() => shared.get('n', 12));
  const [a, setA] = useState(() => shared.get('a', '17'));
  const [base, setBase] = useState(() => shared.get('base', '3'));
  const [exp, setExp] = useState(() => shared.get('exp', '13'));
  const [step, setStep] = useState(() => shared.step ?? 0);
  const [picked, setPicked] = useState(() => shared.get('picked', 5));
  useShareSnapshot({ mode, n, a, base, exp, picked }, step);

  const reduction = exploreReduction(toInt(a), n);
  const power = explorePower(toInt(base), toInt(exp), n);
  const inverses = exploreInverses(n);
  const pickedValue = Math.min(picked, n - 1);
  const euclid = explainInverse(pickedValue, n);

  const moves = power.ok ? power.value.moves : [];
  const current = Math.min(step, Math.max(moves.length - 1, 0));
  const resetSteps =
    <T,>(set: (v: T) => void) =>
    (v: T) => {
      set(v);
      setStep(0);
    };

  let scene: ClockSceneProps = { n };
  if (mode === 'reduce' && reduction.ok)
    scene = { n, active: reduction.value.remainder, helixTo: reduction.value.a };
  if (mode === 'power' && power.ok)
    scene = {
      n,
      path: moves.slice(0, current + 1).map((m) => m.value),
      active: moves[current]?.value,
    };
  if (mode === 'inverse' && inverses.ok)
    scene = {
      n,
      pairs: inverses.value.pairs,
      dimmed: inverses.value.nonInvertible,
      active: pickedValue,
    };

  return (
    <div className="lab-layout">
      <aside className="lab-panel">
        <div className="tabs" role="tablist" aria-label="Režim">
          {MODES.map((m) => (
            <button
              key={m.id}
              role="tab"
              aria-selected={mode === m.id}
              className={mode === m.id ? 'tab is-active' : 'tab'}
              onClick={() => setMode(m.id)}
            >
              {m.label}
            </button>
          ))}
        </div>

        <label className="field">
          <span>
            Modul n = <strong>{n}</strong>
          </span>
          <input
            type="range"
            min={CLOCK_MIN}
            max={CLOCK_MAX}
            value={n}
            aria-label="Modul n"
            onChange={(e) => resetSteps(setN)(Number(e.target.value))}
          />
        </label>

        {mode === 'reduce' && (
          <section>
            <NumberField label="San a" value={a} onChange={setA} />
            {reduction.ok ? (
              <>
                <p className="formula" data-testid="result">
                  {reduction.value.equation}
                </p>
                <p>
                  <strong>{reduction.value.a}</strong> sany {n} sagatly halkada{' '}
                  <strong>{Math.abs(reduction.value.quotient)}</strong> gezek doly aýlanýar we{' '}
                  <strong>{reduction.value.remainder}</strong> belgisinde saklanýar. Spiral bitin
                  sanlary, halka bolsa olaryň <em>galyndylaryny</em> görkezýär.
                </p>
              </>
            ) : (
              <ErrorText message={reduction.error} />
            )}
          </section>
        )}

        {mode === 'power' && (
          <section>
            <div className="field-row">
              <NumberField label="Esas b" value={base} onChange={resetSteps(setBase)} />
              <NumberField label="Dereje e" value={exp} onChange={resetSteps(setExp)} />
            </div>
            {power.ok ? (
              <>
                <p className="formula" data-testid="result">
                  {power.value.base}
                  <sup>{power.value.exponent}</sup> mod {n} = {power.value.result}
                </p>
                <p>
                  e ikilikde: <code>{power.value.binary}</code>. Her bit üçin
                  <em> kwadrata göter</em>, bit 1 bolsa hem <em>b-ä köpelt</em>.
                </p>
                <div className="stepper">
                  <button
                    onClick={() => setStep(Math.max(current - 1, 0))}
                    disabled={current === 0}
                  >
                    ← Öňki
                  </button>
                  <span>
                    {current + 1} / {moves.length}
                  </span>
                  <button
                    onClick={() => setStep(current + 1)}
                    disabled={current >= moves.length - 1}
                  >
                    Indiki →
                  </button>
                  <button onClick={() => setStep(moves.length - 1)}>Ahyry</button>
                </div>
                <ol className="steps">
                  {moves.slice(0, 40).map((m, i) => (
                    <li
                      key={i}
                      className={i === current ? 'is-current' : i < current ? 'is-done' : ''}
                    >
                      {m.label}
                    </li>
                  ))}
                </ol>
                <p className="muted">
                  Square-and-multiply: <strong>{power.value.fastMultiplications}</strong> köpeltme.
                  Ýönekeý usul: <strong>{power.value.naiveMultiplications.toLocaleString()}</strong>{' '}
                  köpeltme. RSA we ECDSA şu tizlik sebäpli amaly taýdan ulanyp bolýar.
                </p>
              </>
            ) : (
              <ErrorText message={power.error} />
            )}
          </section>
        )}

        {mode === 'inverse' && inverses.ok && (
          <section>
            <p>
              φ({n}) = <strong>{inverses.value.totient}</strong> sanyň tersi bar.{' '}
              {inverses.value.isField
                ? `${n} ýönekeý san: 0-dan başga her sanyň tersi bar (meýdan).`
                : `Çal sanlaryň ${n} bilen umumy bölüjisi bar, şonuň üçin olaryň tersi ýok.`}
            </p>
            <label className="field">
              <span>San a</span>
              <select value={pickedValue} onChange={(e) => setPicked(Number(e.target.value))}>
                {Array.from({ length: n }, (_, k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </label>
            {euclid.ok && (
              <>
                <p className="formula" data-testid="result">
                  {euclid.value.inverse === undefined
                    ? `${pickedValue}⁻¹ mod ${n} ýok`
                    : `${pickedValue}⁻¹ ≡ ${euclid.value.inverse} (mod ${n})`}
                </p>
                <p className="muted">Ýewklidiň algoritmi:</p>
                <ol className="steps">
                  {euclid.value.lines.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ol>
              </>
            )}
          </section>
        )}

        <details className="why">
          <summary>Blokçeýnde näme üçin gerek?</summary>
          <p>
            Bitcoin-iň ECDSA goly, RSA we Diffie–Hellman hemmesi modul arifmetikada işleýär. Uly
            sanlar halka "dolanyp" gelýär, şonuň üçin netijeden yza gaýdyp, başlangyç sany tapmak
            kyn. Kriptografiýanyň howpsuzlygy şu kynçylyga daýanýar.
          </p>
        </details>
      </aside>

      <div className="lab-canvas" aria-label="3D sagat halkasy">
        <ClockScene {...scene} />
      </div>
    </div>
  );
}
