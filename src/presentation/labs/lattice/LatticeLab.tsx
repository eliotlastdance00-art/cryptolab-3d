import { useMemo, useState } from 'react';
import {
  BAD_BASIS,
  GOOD_BASIS,
  latticePoints,
  linearAttack,
  LWE_SHAPE,
  lweSetup,
  MAX_NOISE,
  noiseExperiment,
  randomTarget,
  reduceBasis,
  scrambleBasis,
  sendBit,
  solveCvp,
  viewBasis,
  type Basis3,
  type CvpView,
  type LinearAttackView,
  type LweMessage,
} from '@application/index';
import { useSharedParams, useShareSnapshot } from '../../share/SharedState';
import LatticeScene, { BASIS_COLORS } from '../../scenes/LatticeScene';
import NoiseClockScene from '../../scenes/NoiseClockScene';
import { LabLink } from '../../components/LabLink';

type Mode = 'lattice' | 'lwe';
const fmtVec = (v: readonly number[]) =>
  `(${v.map((x) => (Number.isInteger(x) ? x : x.toFixed(1))).join(', ')})`;

export default function LatticeLab() {
  const shared = useSharedParams();
  const [mode, setMode] = useState<Mode>(() => shared.get('mode', 'lattice') as Mode);
  const [seed, setSeed] = useState(() => shared.get('seed', 1));

  const [basis, setBasis] = useState<Basis3>(GOOD_BASIS);
  const [cvp, setCvp] = useState<CvpView | null>(null);
  const view = viewBasis(basis);
  const points = useMemo(() => latticePoints(basis), [basis]);

  const [noise, setNoise] = useState(() => shared.get('noise', 2));
  const [bit, setBit] = useState<0 | 1>(1);
  const [message, setMessage] = useState<LweMessage | null>(null);
  const [experiment, setExperiment] = useState<{ trials: number; errors: number } | null>(null);
  const [attack, setAttack] = useState<LinearAttackView | null>(null);
  useShareSnapshot({ mode, seed, noise });
  const setup = useMemo(() => lweSetup(noise, 7), [noise]);

  const applyBasis = (next: Basis3) => {
    setBasis(next);
    setCvp(cvp ? solveCvp(next, cvp.target) : null);
  };
  const nextSeed = () => {
    setSeed(seed + 1);
    return seed;
  };

  return (
    <div className="lab-layout">
      <aside className="lab-panel">
        <div className="tabs" role="tablist" aria-label="Režim">
          {(
            [
              ['lattice', 'Gözenek'],
              ['lwe', 'LWE'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              role="tab"
              aria-selected={mode === id}
              className={mode === id ? 'tab is-active' : 'tab'}
              onClick={() => setMode(id)}
            >
              {label}
            </button>
          ))}
        </div>

        {mode === 'lattice' && (
          <section>
            <p>
              Gözenek: bazis wektorlarynyň ähli <strong>bitin</strong> kombinasiýalary. Şol bir
              gözenegiň gowy we erbet bazisleri bar.
            </p>
            <div className="stepper">
              <button onClick={() => applyBasis(GOOD_BASIS)}>Gowy bazis</button>
              <button onClick={() => applyBasis(BAD_BASIS)}>Erbet bazis</button>
              <button onClick={() => applyBasis(scrambleBasis(basis, nextSeed()))}>Garyşdyr</button>
              <button onClick={() => applyBasis(reduceBasis(basis))}>LLL</button>
            </div>
            <table className="safety-table">
              <thead>
                <tr>
                  <th>Wektor</th>
                  <th>Koordinatalar</th>
                  <th>Uzynlyk</th>
                </tr>
              </thead>
              <tbody>
                {basis.map((v, i) => (
                  <tr key={i}>
                    <td style={{ color: BASIS_COLORS[i] }}>b{['₁', '₂', '₃'][i]}</td>
                    <td data-testid={`basis-${i}`}>{fmtVec(v)}</td>
                    <td>{view.lengths[i]?.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <dl className="stats">
              <dt>Göwrüm |det B|</dt>
              <dd data-testid="det">{view.determinant}</dd>
              <dt>Hadamard gatnaşygy</dt>
              <dd data-testid="hadamard">{view.hadamard.toFixed(3)}</dd>
            </dl>
            <p className="muted">
              Göwrüm hemişe şol bir: gözenek üýtgemeýär. Hadamard gatnaşygy 1-e golaý bolsa, bazis
              gowy (gysga, perpendikulýar wektorlar). 0-a golaý bolsa, erbet (uzyn, parallele
              golaý).
            </p>
            <button
              className="tab"
              onClick={() => setCvp(solveCvp(basis, randomTarget(nextSeed())))}
            >
              Täze nyşana: iň ýakyn nokady tap
            </button>
            {cvp && (
              <>
                <p className={cvp.correct ? 'formula' : 'formula outcome-bad'} data-testid="result">
                  {cvp.correct
                    ? `✓ Babai iň ýakyn nokady tapdy: ${fmtVec(cvp.babai.point)}`
                    : `✗ Babai ýalňyşdy: ${fmtVec(cvp.babai.point)}, iň ýakyny ${fmtVec(cvp.closest.point)}`}
                </p>
                <p className="muted">
                  Nyşana {fmtVec(cvp.target)}. Aralyk: Babai {cvp.babai.distance.toFixed(2)}, iň
                  gowusy {cvp.closest.distance.toFixed(2)}.
                </p>
              </>
            )}
            <p className="muted">
              <strong>Babai tegelekleme:</strong> nyşanany bazisde ýazyp, koordinatalary
              tegeleklemek. Gowy bazis bilen bu iň ýakyn nokady berýär, erbet bazis bilen bolsa
              köplenç uzakdaky nokady berýär. Gowy bazis gizlin açar, erbet bazis açyk açar bolup
              biler (GGH ideýasy). 3 ölçegde LLL erbet bazisi aňsat düzedýär, ýöne 500+ ölçegde iň
              gowy belli algoritmler hem eksponensial wagt talap edýär.
            </p>
          </section>
        )}

        {mode === 'lwe' && (
          <section>
            <p className="formula">
              n = {LWE_SHAPE.n}, m = {LWE_SHAPE.m}, q = {LWE_SHAPE.q}
            </p>
            <p className="muted">
              Açyk açar: b = A·s + e (mod q). Her eᵢ kiçi tötänleýin ses. Gizlin açar s.
            </p>
            <label className="field">
              <span>
                Ses:{' '}
                <strong>
                  eᵢ ∈ [−{noise}, {noise}]
                </strong>
              </span>
              <input
                type="range"
                min={0}
                max={MAX_NOISE}
                value={noise}
                aria-label="Ses"
                onChange={(e) => {
                  setNoise(Number(e.target.value));
                  setMessage(null);
                  setExperiment(null);
                  setAttack(null);
                }}
              />
            </label>
            <div className="tabs" role="group" aria-label="Bit">
              {([0, 1] as const).map((b) => (
                <button
                  key={b}
                  className={bit === b ? 'tab is-active' : 'tab'}
                  aria-pressed={bit === b}
                  onClick={() => setBit(b)}
                >
                  bit {b}
                </button>
              ))}
            </div>
            {setup.ok && (
              <>
                <div className="stepper">
                  <button onClick={() => setMessage(sendBit(setup.value, bit, nextSeed()))}>
                    🔒 Şifrle we aç
                  </button>
                  <button onClick={() => setExperiment(noiseExperiment(setup.value, nextSeed()))}>
                    100 bit synag
                  </button>
                </div>
                {message && (
                  <>
                    <ol className="transcript">
                      <li>
                        Setirler S = {'{'}
                        {message.ciphertext.subset.join(', ')}
                        {'}'}
                      </li>
                      <li>
                        u = Σ aᵢ = <code>{fmtVec(message.ciphertext.u)}</code>
                      </li>
                      <li>
                        v = Σ bᵢ + bit·{Math.floor(LWE_SHAPE.q / 2)} ={' '}
                        <code>{message.ciphertext.v}</code>
                      </li>
                      <li>
                        d = v − ⟨u, s⟩ = <code>{message.decryption.d}</code> (ses{' '}
                        {message.decryption.noise >= 0 ? '+' : ''}
                        {message.decryption.noise})
                      </li>
                    </ol>
                    <p
                      className={message.correct ? 'formula' : 'formula outcome-bad'}
                      data-testid="result"
                    >
                      {message.correct
                        ? `✓ Açyldy: bit ${message.decryption.bit}`
                        : `✗ Ýalňyş açyldy: ${message.bit} iberildi, ${message.decryption.bit} alyndy`}
                    </p>
                  </>
                )}
                {experiment && (
                  <p className="formula" data-testid="experiment">
                    {experiment.errors}/{experiment.trials} bit ýalňyş açyldy
                  </p>
                )}
                <p className="muted">
                  Ses jemi q/4 ≈ {Math.floor(LWE_SHAPE.q / 4)}-den kiçi bolsa, açmak hemişe dogry.
                  Ses köpelse, nokat beýleki zona geçýär we bit ýalňyş açylýar.
                </p>
                <button className="tab" onClick={() => setAttack(linearAttack(setup.value))}>
                  Hüjüm: Gauss usuly bilen s-i tap
                </button>
                {attack && (
                  <p
                    className={attack.success ? 'formula outcome-bad' : 'formula'}
                    data-testid="attack"
                  >
                    {attack.success
                      ? `✗ s = ${fmtVec(attack.recovered ?? [])} tapyldy: sessiz ulgam gowşak!`
                      : `✓ Hüjüm şowsuz: tapylan ${attack.recovered ? fmtVec(attack.recovered) : '—'}, hakyky s başga`}
                  </p>
                )}
              </>
            )}
            <details className="why">
              <summary>Shor näme üçin ECDSA-ny döwýär, LWE-ni däl?</summary>
              <p>
                Shor algoritmi kwant kompýuterinde <strong>periody</strong> tapýar. Diskret logarifm
                (ECDSA, <LabLink id="elliptic-curves" />) we faktorlara dagytmak (RSA) periody
                tapmaga getirilýär, şonuň üçin olar polinomial wagtda döwülýär. LWE we gözenek
                meseleleri üçin şeýle gurluş tapylmady. Belli kwant algoritmleri olara diňe kiçi
                tizlenme berýär. NIST 2024-nji ýylda LWE esasly <strong>ML-KEM</strong> (Kyber, FIPS
                203) we <strong>ML-DSA</strong> (Dilithium, FIPS 204) standartlaryny kabul etdi.
              </p>
            </details>
          </section>
        )}

        <details className="why">
          <summary>Blokçeýnde näme üçin gerek?</summary>
          <p>
            Bitcoin we Ethereum gollary ECDSA/Schnorr ulanýar, olary uly kwant kompýuteri Shor
            algoritmi bilen döwüp biler. Açyk açary eýýäm görünýän salgylar ilkinji howp astynda.
            Şonuň üçin blokçeýnler kwantdan soňky gollara geçmegi meýilleşdirýär. Bu gollar
            ýokardaky gözenek matematikasyna esaslanýar.
          </p>
        </details>
      </aside>

      <div
        className="lab-canvas"
        aria-label={mode === 'lattice' ? 'Gözenek 3D sahnasy' : 'LWE sagat sahnasy'}
      >
        {mode === 'lattice' ? (
          <LatticeScene points={points} basis={basis} cvp={cvp} />
        ) : (
          <NoiseClockScene q={LWE_SHAPE.q} d={message?.decryption.d} sent={message?.bit} />
        )}
      </div>
    </div>
  );
}
