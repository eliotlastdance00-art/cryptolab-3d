import { useState } from 'react';
import {
  challengeSize,
  cheaterCrowd,
  CROWD_SIZE,
  MAX_CAVE_ROUNDS,
  nonceReuse,
  playCaveRound,
  roundsForSoundness,
  runSchnorrRound,
  schnorrKeys,
  SCHNORR_GROUP,
  startCave,
  summarizeCave,
  type ChallengeSpace,
  type ExtractionView,
  type HistogramBin,
  type SchnorrTranscript,
} from '@application/index';
import { useSharedParams, useShareSnapshot } from '../../share/SharedState';
import { formatProbability } from '../../components/formatProbability';
import { HistogramChart } from '../../components/HistogramChart';
import CaveScene from '../../scenes/CaveScene';

type Mode = 'cave' | 'schnorr';
const G = SCHNORR_GROUP;

const CROWD_TEXT = {
  caption: `Diri galan aldawçylar (${CROWD_SIZE}-den)`,
  ariaLabel: 'Her tapgyrdan soň diri galan aldawçylaryň sany',
  observed: 'synag',
  expected: `nazaryýet ${CROWD_SIZE}/2ⁿ`,
  column: 'Tapgyr',
  hint: 'Sütüniň üstünde saklaň',
  binLabel: (b: HistogramBin) => `${b.from}`,
  readout: (b: HistogramBin) =>
    `${b.from}-nji tapgyrdan soň: ${b.observed} aldawçy (garaşylýan ${b.expected.toFixed(1)})`,
};

export default function ZkLab() {
  const shared = useSharedParams();
  const [mode, setMode] = useState<Mode>(() => shared.get('mode', 'cave') as Mode);
  const [honest, setHonest] = useState(() => shared.get('honest', true));
  const [seed, setSeed] = useState(() => shared.get('seed', 1));
  const [cave, setCave] = useState(() => startCave(honest, seed));
  const [victorView, setVictorView] = useState(false);
  const [crowd, setCrowd] = useState<readonly HistogramBin[] | null>(null);

  const [secretText, setSecretText] = useState('123');
  const [space, setSpace] = useState(() => shared.get('space', 'bit') as ChallengeSpace);
  const [transcript, setTranscript] = useState<SchnorrTranscript | null>(null);
  const [tally, setTally] = useState({ passed: 0, total: 0 });
  const [extraction, setExtraction] = useState<ExtractionView | null>(null);
  useShareSnapshot({ mode, honest, seed, space });
  const keys = schnorrKeys(Number(secretText));

  const summary = summarizeCave(cave);
  const last = cave.rounds.at(-1);

  const reset = (nextHonest: boolean) => {
    const nextSeed = seed + 1;
    setHonest(nextHonest);
    setSeed(nextSeed);
    setCave(startCave(nextHonest, nextSeed));
    setTranscript(null);
    setTally({ passed: 0, total: 0 });
  };

  const play = (rounds: number) => {
    let s = cave;
    for (let i = 0; i < rounds; i++) s = playCaveRound(s);
    setCave(s);
  };

  const caveStatus = () => {
    if (!last) return 'Peggy gowagyň girelgesinde. Victor daşarda garaşýar.';
    const n = cave.rounds.length;
    if (!last.passed)
      return `✗ Aldawçy tutuldy (${n}-nji tapgyr): Peggy ${last.entered} tarapda, Victor ${last.challenge} diýdi.`;
    const via = last.usedDoor ? ' jadyly gapy arkaly' : '';
    const done = summary.finished ? ` ${MAX_CAVE_ROUNDS} tapgyryň hemmesi geçildi.` : '';
    return `✓ ${n}-nji tapgyr: Victor ${last.challenge} diýdi, Peggy ${last.challenge} tarapdan${via} çykdy.${done}`;
  };

  const roleButtons = (
    <div className="tabs" role="group" aria-label="Peggy">
      <button
        className={honest ? 'tab is-active' : 'tab'}
        aria-pressed={honest}
        onClick={() => reset(true)}
      >
        Gizlin sözi bilýär
      </button>
      <button
        className={!honest ? 'tab is-active' : 'tab'}
        aria-pressed={!honest}
        onClick={() => reset(false)}
      >
        Aldawçy
      </button>
    </div>
  );

  return (
    <div className="lab-layout">
      <aside className="lab-panel">
        <div className="tabs" role="tablist" aria-label="Režim">
          {(
            [
              ['cave', 'Gowak'],
              ['schnorr', 'Schnorr'],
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

        <p className="muted">Peggy (subut ediji):</p>
        {roleButtons}

        {mode === 'cave' && (
          <section>
            <label className="check">
              <input
                type="checkbox"
                checked={victorView}
                onChange={(e) => setVictorView(e.target.checked)}
              />{' '}
              Victor-yň gözi bilen (gowagyň içi görünmeýär)
            </label>
            <div className="stepper">
              <button onClick={() => play(1)} disabled={summary.finished}>
                ▶ Bir tapgyr
              </button>
              <button onClick={() => play(10)} disabled={summary.finished}>
                ×10 tapgyr
              </button>
              <button onClick={() => reset(honest)}>Täzeden</button>
            </div>
            <p
              className={last && !last.passed ? 'formula outcome-bad' : 'formula'}
              data-testid="result"
            >
              {caveStatus()}
            </p>
            <dl className="stats">
              <dt>Geçilen tapgyr</dt>
              <dd data-testid="passed">{summary.passed}</dd>
              <dt>Aldawçynyň şansy 2⁻ⁿ</dt>
              <dd>{formatProbability(summary.cheaterChance)}</dd>
              <dt>Victor-yň ynamy</dt>
              <dd>{formatProbability(1 - summary.cheaterChance)}</dd>
            </dl>
            {cave.rounds.length > 0 && (
              <ol className="round-chips" aria-label="Tapgyrlar">
                {cave.rounds.map((r, i) => (
                  <li key={i} className={r.passed ? undefined : 'is-bad'}>
                    {r.entered}→{r.challenge} {r.passed ? '✓' : '✗'}
                  </li>
                ))}
              </ol>
            )}
            <p className="muted">
              Aldawçy her tapgyrda Victor-yň haýsy tarapy saýlajagyny diňe çaklap bilýär, şonuň üçin
              onuň şansy her tapgyrda <strong>ýarym</strong> azalýar. 1% ýalňyşlyk üçin{' '}
              {roundsForSoundness(0.01)} tapgyr, milliondan bir üçin {roundsForSoundness(1e-6)}{' '}
              tapgyr ýeterlik.
            </p>
            <button className="tab" onClick={() => setCrowd(cheaterCrowd(seed))}>
              {CROWD_SIZE} aldawçyny gowaga goýber
            </button>
            {crowd && <HistogramChart bins={crowd} text={CROWD_TEXT} />}
          </section>
        )}

        {mode === 'schnorr' && (
          <section>
            <p className="formula">
              p = {String(G.p)}, q = {String(G.q)}, g = {String(G.g)}
            </p>
            <label className="field">
              <span>Peggy-niň gizlin sany x</span>
              <input
                inputMode="numeric"
                aria-label="Gizlin san x"
                value={secretText}
                onChange={(e) => {
                  setSecretText(e.target.value);
                  setTranscript(null);
                  setExtraction(null);
                }}
              />
            </label>
            {keys.ok ? (
              <p className="muted">
                Açyk açar: y = g<sup>x</sup> mod p = <strong>{String(keys.value.publicKey)}</strong>
              </p>
            ) : (
              <p className="formula outcome-bad">{keys.error}</p>
            )}
            <label className="field">
              <span>Victor-yň çagyryş giňişligi</span>
              <select
                aria-label="Çagyryş giňişligi"
                value={space}
                onChange={(e) => {
                  setSpace(e.target.value as ChallengeSpace);
                  setTally({ passed: 0, total: 0 });
                }}
              >
                <option value="bit">1 bit: c ∈ {'{0, 1}'}</option>
                <option value="full">Doly: c ∈ [0, {String(G.q)})</option>
              </select>
            </label>
            <div className="stepper">
              <button
                disabled={!keys.ok}
                onClick={() => {
                  if (!keys.ok) return;
                  const r = runSchnorrRound(keys.value, honest, space, seed);
                  setSeed(r.randomState);
                  setTranscript(r.transcript);
                  setTally((t) => ({
                    passed: t.passed + (r.transcript.verification.valid ? 1 : 0),
                    total: t.total + 1,
                  }));
                }}
              >
                ▶ Tapgyr geçir
              </button>
            </div>
            {transcript && (
              <ol className="transcript">
                <li>
                  Peggy → Victor: t ={' '}
                  {transcript.honest ? (
                    <>
                      g<sup>r</sup> mod p
                    </>
                  ) : (
                    <>
                      g<sup>s</sup>·y<sup>−c′</sup>, c′ = {String(transcript.guess)} (çaklama)
                    </>
                  )}{' '}
                  = <code>{String(transcript.commitment)}</code>
                </li>
                <li>
                  Victor → Peggy: c = <code>{String(transcript.challenge)}</code>
                </li>
                <li>
                  Peggy → Victor: s = {transcript.honest ? 'r + c·x mod q' : 'öňünden saýlanan'} ={' '}
                  <code>{String(transcript.response)}</code>
                </li>
                <li>
                  Barlag: g<sup>s</sup> = <code>{String(transcript.verification.left)}</code>, t·y
                  <sup>c</sup> = <code>{String(transcript.verification.right)}</code>
                </li>
              </ol>
            )}
            {transcript && (
              <p
                className={transcript.verification.valid ? 'formula' : 'formula outcome-bad'}
                data-testid="result"
              >
                {transcript.verification.valid
                  ? '✓ Victor kabul etdi'
                  : '✗ Victor ret etdi: g^s ≠ t·y^c'}
              </p>
            )}
            <dl className="stats">
              <dt>Kabul edilen</dt>
              <dd data-testid="schnorr-tally">
                {tally.passed}/{tally.total}
              </dd>
              <dt>Aldawçynyň şansy 1/|C|</dt>
              <dd>{formatProbability(1 / Number(challengeSize(space)))}</dd>
            </dl>
            <details className="why">
              <summary>Näme üçin «nol bilim»?</summary>
              <p>
                Aldawçynyň ulanýan usuly (c-ni öňünden saýlap, t = g<sup>s</sup>·y<sup>−c</sup>{' '}
                hasaplamak) <strong>simulýator</strong> diýlip atlandyrylýar. Simulýator x-i
                bilmezden hakyky ýaly transkript döredýär. Diýmek, Victor-yň gören transkripti x
                barada hiç zat aýtmaýar. Emma simulýator c-ni t-den <strong>öň</strong> bilmeli.
                Hakyky protokolda Victor c-ni t-den soň saýlaýar, şonuň üçin x-siz kabul edilmek
                diňe 1/|C| ähtimallyk bilen bolýar.
              </p>
            </details>
            <button
              className="tab"
              disabled={!keys.ok}
              onClick={() => {
                if (!keys.ok) return;
                setExtraction(nonceReuse(keys.value, seed));
                setSeed(seed + 1);
              }}
            >
              r-i gaýtadan ulan (ýalňyşlyk)
            </button>
            {extraction && (
              <>
                <p className="muted">
                  Bir t = {String(extraction.commitment)} üçin iki jogap: (c₁, s₁) = (
                  {String(extraction.first.challenge)}, {String(extraction.first.response)}), (c₂,
                  s₂) = ({String(extraction.second.challenge)}, {String(extraction.second.response)}
                  )
                </p>
                <p className="formula outcome-bad" data-testid="extracted">
                  x = (s₁ − s₂)/(c₁ − c₂) mod q = {String(extraction.extracted)}: gizlin san
                  ogurlandy!
                </p>
                <p className="muted">
                  2010-njy ýylda Sony PlayStation 3-iň ECDSA açary şeýle ogurlandy: her golda şol
                  bir r ulanylypdyr.
                </p>
              </>
            )}
          </section>
        )}

        <details className="why">
          <summary>Blokçeýnde näme üçin gerek?</summary>
          <p>
            Nol bilim subutnamalary gizlin maglumaty açmazdan bir zady subut etmäge mümkinçilik
            berýär. <strong>Zcash</strong> geleşigiň möçberini we taraplaryny gizleýär, emma onuň
            dogrulygyny subut edýär. <strong>zk-rollup</strong>-lar (zkSync, Starknet) müňlerçe
            geleşigi bir gysga subutnama bilen Ethereum-a ýazýar. Olaryň hemmesiniň esasynda şu
            ýerdäki üç häsiýet ýatyr: dolulyk, saglyk we nol bilim.
          </p>
        </details>
      </aside>

      <div className="lab-canvas" aria-label="Nol bilim 3D sahnasy">
        <CaveScene
          round={mode === 'cave' ? last : undefined}
          roundIndex={cave.rounds.length}
          victorView={victorView}
        />
      </div>
    </div>
  );
}
