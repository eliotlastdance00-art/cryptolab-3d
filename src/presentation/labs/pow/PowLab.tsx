import { useEffect, useMemo, useRef, useState } from 'react';
import {
  buildChain,
  CHAIN_BITS,
  continueMining,
  DEFAULT_CHAIN_DATA,
  editBlock,
  exploreDifficulty,
  HEADER_PRESETS,
  inspectHeader,
  MAX_EXPERIMENT_BITS,
  MAX_MINING_BITS,
  MIN_BITS,
  remineBlock,
  startMining,
  validateChain,
  type ChainBlock,
  type MiningState,
} from '@application/index';
import { ComputeStatus } from '../../compute/ComputeStatus';
import { useCompute } from '../../compute/useCompute';
import { useSharedParams, useShareSnapshot } from '../../share/SharedState';
import { ByteInspector } from '../../components/ByteInspector';
import { HistogramChart } from '../../components/HistogramChart';
import ChainScene from '../../scenes/ChainScene';
import HashPyramidScene from '../../scenes/HashPyramidScene';
import HeaderScene from '../../scenes/HeaderScene';
import { LabLink } from '../../components/LabLink';

type Mode = 'mine' | 'chain' | 'stats' | 'header';
const FRAME_BUDGET_MS = 12;

const fmt = (n: number) => Math.round(n).toLocaleString('en-US').replace(/,/g, ' ');

/** Hash with its leading zero hex digits highlighted. */
function ZeroHash({ hash }: { hash: string }) {
  const zeros = hash.match(/^0*/)?.[0].length ?? 0;
  return (
    <code className="hex">
      <span className="zero-bits">{hash.slice(0, zeros)}</span>
      {hash.slice(zeros)}
    </code>
  );
}

function useMining(initial: MiningState | undefined) {
  const [state, setState] = useState(initial);
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const current = useRef(initial);
  const chunk = useRef(2000);

  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let last = performance.now();
    const tick = () => {
      const s = current.current;
      if (!s || s.found) return;
      // Mine synchronously here (not in a state updater) so the frame budget measures real work.
      const t0 = performance.now();
      const next = continueMining(s, chunk.current);
      const now = performance.now();
      chunk.current = Math.max(
        200,
        Math.min(50_000, Math.round((chunk.current * FRAME_BUDGET_MS) / Math.max(now - t0, 1))),
      );
      current.current = next;
      setState(next);
      const delta = now - last; // capture before `last` moves: the updater runs later
      last = now;
      setElapsed((e) => e + delta);
      if (next.found) setRunning(false);
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running]);

  const reset = (next: MiningState | undefined) => {
    current.current = next;
    setRunning(false);
    setElapsed(0);
    setState(next);
  };
  return { state, running, setRunning, elapsed, reset };
}

export default function PowLab() {
  const shared = useSharedParams();
  const [mode, setMode] = useState<Mode>(() => shared.get('mode', 'mine') as Mode);
  const [data, setData] = useState(() => shared.get('data', 'Aýna → Merdan: 5 BTC'));
  const [bits, setBits] = useState(() => shared.get('bits', 16));
  // The first mining run starts from the initial (possibly shared) data and difficulty.
  const [initial] = useState(() => {
    const r = startMining(data, bits);
    return r.ok ? r.value : undefined;
  });
  const mining = useMining(initial);
  const difficulty = exploreDifficulty(bits);

  const [chain, setChain] = useState<ChainBlock[]>(() => buildChain(DEFAULT_CHAIN_DATA));
  const [selected, setSelected] = useState(1);
  const validated = useMemo(() => validateChain(chain), [chain]);

  const [expBits, setExpBits] = useState(() => shared.get('expBits', 6));
  const experimentJob = useCompute('pow-experiment');
  const experiment = experimentJob.value?.ok ? experimentJob.value.value : undefined;
  const [seed, setSeed] = useState(0);

  const restart = (nextData: string, nextBits: number) => {
    const r = startMining(nextData, nextBits);
    mining.reset(r.ok ? r.value : undefined);
  };

  const [headerHex, setHeaderHex] = useState(() =>
    shared.get('header', HEADER_PRESETS[0]?.hex ?? ''),
  );
  const [field, setField] = useState<string | null>(null);
  useShareSnapshot({ mode, data, bits, expBits, header: headerHex });
  const header = useMemo(() => inspectHeader(headerHex), [headerHex]);

  const s = mining.state;
  const rate = mining.elapsed > 0 && s ? (s.attempts / mining.elapsed) * 1000 : 0;
  const block = validated[selected];

  return (
    <div className="lab-layout">
      <aside className="lab-panel">
        <div className="tabs" role="tablist" aria-label="Režim">
          {(
            [
              ['mine', 'Mining'],
              ['chain', 'Zynjyr'],
              ['stats', 'Ähtimallyk'],
              ['header', 'Sözbaşy'],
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

        {mode === 'mine' && (
          <section>
            <label className="field">
              <span>Blogyň maglumaty</span>
              <input
                value={data}
                onChange={(e) => {
                  setData(e.target.value);
                  restart(e.target.value, bits);
                }}
              />
            </label>
            <label className="field">
              <span>
                Kynlyk: <strong>{bits}</strong> nol bit
              </span>
              <input
                type="range"
                min={MIN_BITS}
                max={MAX_MINING_BITS}
                value={bits}
                aria-label="Kynlyk"
                onChange={(e) => {
                  const b = Number(e.target.value);
                  setBits(b);
                  restart(data, b);
                }}
              />
            </label>
            {difficulty.ok && (
              <dl className="stats">
                <dt>Ortaça synanyşyk (2^{bits})</dt>
                <dd>{fmt(difficulty.value.expectedAttempts)}</dd>
                <dt>99% ynam üçin</dt>
                <dd>{fmt(difficulty.value.attemptsFor99)}</dd>
              </dl>
            )}
            <div className="stepper">
              <button onClick={() => mining.setRunning(!mining.running)} disabled={!s || !!s.found}>
                {mining.running ? '❚❚ Sakla' : '▶ Mining başlat'}
              </button>
              <button onClick={() => restart(data, bits)}>Täzeden</button>
            </div>
            {s && (
              <>
                <dl className="stats">
                  <dt>Synanyşyk</dt>
                  <dd data-testid="attempts">{fmt(s.attempts)}</dd>
                  <dt>Tizlik</dt>
                  <dd>{fmt(rate)} H/s</dd>
                  <dt>Iň gowy</dt>
                  <dd>{Math.max(s.bestZeroBits, 0)} nol bit</dd>
                </dl>
                {s.found ? (
                  <>
                    <p className="formula" data-testid="result">
                      ✓ Tapyldy: nonce = {fmt(s.found.nonce)}
                    </p>
                    <ZeroHash hash={s.found.hash} />
                    <p className="muted">
                      {fmt(s.attempts)} synanyşyk (garaşylýan {fmt(2 ** bits)}). Barlamak bolsa
                      bary-ýogy <strong>bir</strong> hash talap edýär: işi subut etmek kyn, barlamak
                      aňsat.
                    </p>
                  </>
                ) : (
                  <>
                    <p className="formula" data-testid="result">
                      {mining.running ? 'Gözlenýär…' : 'Taýýar'}
                    </p>
                    {s.bestHash && <ZeroHash hash={s.bestHash} />}
                  </>
                )}
              </>
            )}
            <p className="muted">
              Her synanyşyk piramidada bir nokat bolup, hash-ynyň başyndaky nol bitleriň sanyna görä
              basgançaga düşýär. Her basgançakda öňküsine garanyňda takmynan{' '}
              <strong>iki esse az</strong> nokat bar.
            </p>
          </section>
        )}

        {mode === 'chain' && (
          <section>
            <p>
              Her blok öňki blogyň hash-yny saklaýar we {CHAIN_BITS} nol bitlik PoW talap edýär. Bir
              blogy üýtgediň: şol blok we ondan soňky <strong>ähli</strong> bloklar döwülýär.
            </p>
            <ol className="tx-list">
              {chain.map((b) => (
                <li key={b.index} className={b.index === selected ? 'is-selected' : undefined}>
                  <input
                    aria-label={`Blok ${b.index}`}
                    value={b.data}
                    onFocus={() => setSelected(b.index)}
                    onChange={(e) => setChain(editBlock(chain, b.index, e.target.value))}
                  />
                </li>
              ))}
            </ol>
            {block && (
              <>
                <p className="formula" data-testid="result">
                  {validated.every((b) => b.valid)
                    ? '✓ Zynjyr dogry'
                    : `✗ ${validated.filter((b) => !b.valid).length} blok döwük`}
                </p>
                <p className="muted">
                  Blok #{block.index}: nonce {block.nonce}, {block.zeroBits} nol bit,{' '}
                  {block.linked ? 'öňki bloga baglanan' : 'öňki blogyň hash-y gabat gelmeýär'}.
                </p>
                <div className="stepper">
                  <button
                    onClick={() => setChain(remineBlock(chain, selected))}
                    disabled={block.valid}
                  >
                    Blok #{block.index}-i gaýtadan mine et
                  </button>
                  <button onClick={() => setChain(buildChain(DEFAULT_CHAIN_DATA))}>
                    Asyl ýagdaý
                  </button>
                </div>
                <p className="muted">
                  Hüjümçi diňe bir blogy däl, ondan soňky ähli bloklary hem gaýtadan mine etmeli.
                  Mundan başga, tutuş ulgamdan has çalt işlemeli. Bu barada:{' '}
                  <LabLink id="consensus" />.
                </p>
              </>
            )}
          </section>
        )}

        {mode === 'stats' && (
          <section>
            <label className="field">
              <span>
                Kynlyk: <strong>{expBits}</strong> bit (ortaça {2 ** expBits} synanyşyk)
              </span>
              <input
                type="range"
                min={MIN_BITS}
                max={MAX_EXPERIMENT_BITS}
                value={expBits}
                aria-label="Synagyň kynlygy"
                onChange={(e) => setExpBits(Number(e.target.value))}
              />
            </label>
            <button
              className="tab"
              aria-disabled={experimentJob.status === 'running'}
              onClick={() => {
                if (experimentJob.status === 'running') return;
                experimentJob.start({ bits: expBits, trials: 300, seed });
                setSeed(seed + 1);
              }}
            >
              300 blok mine et
            </button>
            <ComputeStatus
              status={experimentJob.status}
              {...(experimentJob.share !== undefined && { share: experimentJob.share })}
              onStop={experimentJob.stop}
            />
            {experiment && (
              <>
                <p className="formula" data-testid="result">
                  Ortaça {experiment.mean.toFixed(1)} (nazaryýet {experiment.theoreticalMean})
                </p>
                <HistogramChart bins={experiment.bins} />
                <p className="muted">
                  Synanyşyklaryň sany <strong>geometrik paýlanyşa</strong> boýun egýär: mining
                  lotereýa ýalydyr. Garaşylýan sanda tapylmagynyň ähtimallygy takmynan 63%. Şonuň
                  üçin Bitcoin bloklarynyň arasyndaky wagt ortaça 10 minut bolsa-da, käwagt 1 minut,
                  käwagt 40 minut dowam edýär.
                </p>
              </>
            )}
          </section>
        )}

        {mode === 'header' && (
          <section>
            <label className="field">
              <span>Hakyky blok</span>
              <select
                value={HEADER_PRESETS.find((p) => p.hex === headerHex)?.id ?? ''}
                onChange={(e) =>
                  setHeaderHex(HEADER_PRESETS.find((p) => p.id === e.target.value)?.hex ?? '')
                }
              >
                <option value="" disabled>
                  (üýtgedilen)
                </option>
                {HEADER_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>80 baýt (hex), üýtgedip görüň</span>
              <textarea
                className="hex-input"
                rows={4}
                spellCheck={false}
                value={headerHex}
                onChange={(e) => setHeaderHex(e.target.value)}
              />
            </label>
            {header.ok ? (
              <>
                <p className="formula" data-testid="result">
                  {header.value.valid ? '✓ hash ≤ target' : '✗ hash > target'}
                </p>
                <p className="muted">
                  SHA-256(SHA-256(sözbaşy)) = <code className="hex">{header.value.hash}</code>
                </p>
                <ByteInspector
                  fields={header.value.fields}
                  active={field}
                  onActive={setField}
                  label="Blok sözbaşysynyň baýtlary"
                />
              </>
            ) : (
              <p className="error" role="alert">
                {header.error}
              </p>
            )}
          </section>
        )}

        <details className="why">
          <summary>Blokçeýnde näme üçin gerek?</summary>
          <p>
            Proof-of-Work blok goşmagy gymmat edýär. Taryhy üýtgetmek isleýän adam şol işiň
            hemmesini gaýtadan etmeli. Bitcoin-iň häzirki kynlygy takmynan 2⁷⁹ synanyşyga deň. Ulgam
            her 2016 blokda kynlygy täzeden sazlaýar, şonuň üçin bloklaryň arasyndaky wagt ortaça 10
            minut bolup galýar.
          </p>
        </details>
      </aside>

      <div className="lab-canvas" aria-label="Proof-of-Work 3D sahnasy">
        {mode === 'header' ? (
          <HeaderScene
            fields={header.ok ? header.value.fields : []}
            active={field}
            onActive={setField}
          />
        ) : mode === 'chain' ? (
          <ChainScene blocks={validated} selected={selected} onSelect={setSelected} />
        ) : (
          <HashPyramidScene
            bits={mode === 'stats' ? expBits : bits}
            darts={mode === 'stats' ? [] : (s?.darts ?? [])}
            found={mode === 'mine' && !!s?.found}
          />
        )}
      </div>
    </div>
  );
}
