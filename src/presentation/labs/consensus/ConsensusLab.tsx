import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  attackCurve,
  exploreAttack,
  MAX_RACE_CONFIRMATIONS,
  MAX_SHARE,
  MIN_SHARE,
  safetyTable,
  SAFE_RISK,
  simulateAttacks,
  startRaceSession,
  stepRace,
  type RaceSession,
  type SimulationView,
} from '@application/index';
import { useSharedParams, useShareSnapshot } from '../../share/SharedState';
import { AttackChart } from '../../components/AttackChart';
import { formatProbability } from '../../components/formatProbability';
import RaceScene from '../../scenes/RaceScene';

type Mode = 'race' | 'math';
const STEP_MS = 380;
const SIMULATIONS = 2000;

const percent = (q: number) => `${Math.round(q * 100)}%`;

function newSession(q: number, z: number, seed: number): RaceSession | undefined {
  const r = startRaceSession(q, z, seed);
  return r.ok ? r.value : undefined;
}

export default function ConsensusLab() {
  const shared = useSharedParams();
  const [mode, setMode] = useState<Mode>(() => shared.get('mode', 'race') as Mode);
  const [q, setQ] = useState(() => shared.get('q', 0.3));
  const [z, setZ] = useState(() => shared.get('z', 2));
  const [seed, setSeed] = useState(() => shared.get('seed', 1));
  const [session, setSession] = useState(() => newSession(q, z, seed));
  const [playing, setPlaying] = useState(false);
  const [tally, setTally] = useState({ attacker: 0, honest: 0 });
  const [simulation, setSimulation] = useState<SimulationView | null>(null);
  useShareSnapshot({ mode, q, z, seed });

  const attack = exploreAttack(q, z);
  const curve = useMemo(() => attackCurve(q), [q]);
  const table = useMemo(() => safetyTable(), []);
  const race = session?.race;
  const finished = !!race && race.outcome !== 'running';

  const current = useRef(session);
  const show = (next: RaceSession | undefined) => {
    current.current = next;
    setSession(next);
  };

  /** Mines one block; when the race ends, stop and record the winner. */
  const advance = useCallback(() => {
    const s = current.current;
    if (!s || s.race.outcome !== 'running') return;
    const next = stepRace(s);
    current.current = next;
    setSession(next);
    if (next.race.outcome !== 'running') {
      const winner = next.race.outcome === 'attacker-wins' ? 'attacker' : 'honest';
      setPlaying(false);
      setTally((t) => ({ ...t, [winner]: t[winner] + 1 }));
    }
  }, []);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(advance, STEP_MS);
    return () => clearInterval(id);
  }, [playing, advance]);

  const configure = (nextQ: number, nextZ: number) => {
    setQ(nextQ);
    setZ(nextZ);
    setPlaying(false);
    setTally({ attacker: 0, honest: 0 });
    setSimulation(null);
    show(newSession(nextQ, nextZ, seed));
  };

  const nextRace = () => {
    const nextSeed = seed + 1;
    setSeed(nextSeed);
    show(newSession(q, z, nextSeed));
    setPlaying(true);
  };

  const status = () => {
    if (!race) return '';
    if (race.outcome === 'attacker-wins')
      return '✗ Iki gezek harçlandy! Hüjümçiniň zynjyry ýetişdi, dogruçyl bloklar ýetim galdy.';
    if (race.outcome === 'honest-wins')
      return `✓ Dogruçyl zynjyr ýeňdi: hüjümçi ${race.giveUpDeficit} blok yzda galyp taşlady.`;
    if (race.honest < race.z) return `Satyjy garaşýar: ${race.honest}/${race.z} tassyklama`;
    return `Haryt iberildi. Hüjümçi ${race.honest - race.attacker} blok yzda, kowalaýar…`;
  };

  const controls = (
    <>
      <label className="field">
        <span>
          Hüjümçiniň hash güýji: <strong>q = {percent(q)}</strong>
        </span>
        <input
          type="range"
          min={MIN_SHARE}
          max={MAX_SHARE}
          step={0.01}
          value={q}
          aria-label="Hüjümçiniň paýy"
          onChange={(e) => configure(Number(e.target.value), z)}
        />
      </label>
      <label className="field">
        <span>
          Tassyklama: <strong>z = {z}</strong>
        </span>
        <input
          type="range"
          min={0}
          max={MAX_RACE_CONFIRMATIONS}
          value={z}
          aria-label="Tassyklama"
          onChange={(e) => configure(q, Number(e.target.value))}
        />
      </label>
    </>
  );

  return (
    <div className="lab-layout">
      <aside className="lab-panel">
        <div className="tabs" role="tablist" aria-label="Režim">
          {(
            [
              ['race', 'Ýaryş'],
              ['math', 'Ähtimallyk'],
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

        {controls}

        {attack.ok && (
          <dl className="stats">
            <dt>Takyk ähtimallyk</dt>
            <dd data-testid="exact">{formatProbability(attack.value.exact)}</dd>
            <dt>Nakamoto (Puasson)</dt>
            <dd>{formatProbability(attack.value.nakamoto)}</dd>
          </dl>
        )}

        {mode === 'race' && race && (
          <section>
            <div className="stepper">
              <button onClick={() => (finished ? nextRace() : setPlaying(!playing))}>
                {finished ? '↻ Täze hüjüm' : playing ? '❚❚ Sakla' : '▶ Hüjüme başla'}
              </button>
              <button onClick={advance} disabled={finished || playing}>
                +1 blok
              </button>
            </div>
            <p
              className={race.outcome === 'attacker-wins' ? 'formula outcome-bad' : 'formula'}
              data-testid="result"
            >
              {status()}
            </p>
            <dl className="stats">
              <dt>Dogruçyl bloklar</dt>
              <dd>{race.honest}</dd>
              <dt>Hüjümçi bloklar (gizlin)</dt>
              <dd>{race.attacker}</dd>
              <dt>Bu sazlamada</dt>
              <dd data-testid="tally">
                {tally.attacker} ýeňiş / {tally.honest} ýeňliş
              </dd>
            </dl>
            <p className="muted">
              Hüjümçi satyja töleýär we şol bir wagtda pullary özüne gaýtarýan gizlin zynjyr gazýar.
              Satyjy <strong>z</strong> tassyklamadan soň harydy iberýär. Gizlin zynjyr dogruçyl
              zynjyra ýetişse, hüjümçi ony çap edýär. Ulgam iň uzyn zynjyry saýlaýar, şonda töleg
              ýatyrylýar.
            </p>
          </section>
        )}

        {mode === 'math' && attack.ok && (
          <section>
            {curve.ok && <AttackChart curve={curve.value} z={z} risk={SAFE_RISK} />}
            <dl className="stats">
              <dt>z blokdan ýetişmek (q/p)^z</dt>
              <dd>{formatProbability(attack.value.catchUp)}</dd>
              <dt>P &lt; 0.1% üçin gerek</dt>
              <dd data-testid="safe">
                {attack.value.safeConfirmations === undefined
                  ? 'hiç haçan (51%)'
                  : `${attack.value.safeConfirmations} tassyklama`}
              </dd>
            </dl>
            {attack.value.majority && (
              <p className="formula outcome-bad">
                q ≥ 50%: köplük hüjümçide. Tassyklama näçe köp bolsa-da, ol hökman ýetişýär.
              </p>
            )}
            <button
              className="tab"
              onClick={() => {
                const r = simulateAttacks(q, z, SIMULATIONS, seed);
                setSeed(seed + 1);
                if (r.ok) setSimulation(r.value);
              }}
            >
              {SIMULATIONS} hüjümi simulirle
            </button>
            {simulation && (
              <p className="formula" data-testid="result">
                Simulýasiýa: {formatProbability(simulation.rate)} ({simulation.wins}/
                {simulation.trials}) · takyk {formatProbability(simulation.exact)} ±{' '}
                {formatProbability(simulation.standardError)}
              </p>
            )}
            <table className="safety-table">
              <caption>Nakamoto-nyň tablisasy: P &lt; 0.1% üçin z</caption>
              <thead>
                <tr>
                  <th>q</th>
                  <th>Nakamoto</th>
                  <th>Takyk</th>
                </tr>
              </thead>
              <tbody>
                {table.map((row) => (
                  <tr key={row.q}>
                    <td>{percent(row.q)}</td>
                    <td>{row.nakamoto}</td>
                    <td>{row.exact}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="muted">
              Nakamoto hüjümçiniň öňegidişligini <strong>Puasson</strong> paýlanyşy bilen takmynan
              hasaplady. Hakykatda bu öňegidişlik <strong>otrisatel binomial</strong> paýlanyşa
              boýun egýär (Grunspan we Pérez-Marco, 2017). Güýçli hüjümçi üçin Nakamoto-nyň
              formulasy gerek bolan tassyklama sanyny azrak görkezýär.
            </p>
          </section>
        )}

        <details className="why">
          <summary>Blokçeýnde näme üçin gerek?</summary>
          <p>
            «Iň uzyn zynjyr» düzgüni merkezsiz ulgamda ylalaşyk döredýär. Ýöne bu düzgün diňe
            dogruçyl gazyjylaryň köplügi bilen howpsuz. Hüjümçiniň zynjyra ýetişmegi
            <strong> tötänleýin aýlanma</strong>, ýagny «kumarçynyň weýran bolmagy» meselesidir: q
            &lt; p bolanda ýetişmek ähtimallygy z bilen eksponensial azalýar. Şonuň üçin birjalar
            uly tölegler üçin 6 ýa-da ondan köp tassyklama garaşýar.
          </p>
        </details>
      </aside>

      <div className="lab-canvas" aria-label="Konsensus 3D sahnasy">
        <RaceScene blocks={race?.blocks ?? []} z={z} outcome={race?.outcome ?? 'running'} />
        <p className="canvas-legend">
          <span className="swatch honest" /> dogruçyl zynjyr <span className="swatch attacker" />{' '}
          hüjümçiniň gizlin zynjyry
        </p>
      </div>
    </div>
  );
}
