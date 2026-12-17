import { useMemo, useState } from 'react';
import {
  CURVE_PRESETS,
  ELLIPTIC_CHALLENGE,
  exploreAddition,
  exploreCurve,
  exploreScalar,
  formatPoint,
  toyEcdsa,
  type PlainPoint,
} from '@application/index';
import TorusScene, {
  pointKey,
  type PointRole,
  type TorusSceneProps,
  type XY,
} from '../../scenes/TorusScene';
import { useSharedParams, useShareSnapshot } from '../../share/SharedState';
import { ChallengeCard } from '../../checkpoints/ChallengeCard';
import { StepStatePanel } from '../../stepper/StepStatePanel';
import { StepThrough } from '../../stepper/StepThrough';
import { stepLabel } from '../../stepper/stepLabels';
import { useStepper } from '../../stepper/useStepper';
import { useI18n } from '../../i18n';
import { LabLink } from '../../components/LabLink';

type Mode = 'points' | 'add' | 'scalar' | 'ecdsa';

const MODES: readonly [Mode, string][] = [
  ['points', 'Nokatlar'],
  ['add', 'P + Q'],
  ['scalar', 'k·P'],
  ['ecdsa', 'ECDSA'],
];

const toInt = (raw: string) => (raw.trim() === '' ? Number.NaN : Number(raw));

function ErrorText({ message }: { message: string }) {
  return (
    <p className="error" role="alert">
      {message}
    </p>
  );
}

function PointSelect(props: {
  label: string;
  value: number;
  points: readonly XY[];
  onChange: (index: number) => void;
}) {
  return (
    <label className="field">
      <span>{props.label}</span>
      <select value={props.value} onChange={(e) => props.onChange(Number(e.target.value))}>
        {props.points.map((q, i) => (
          <option key={pointKey(q)} value={i}>
            {formatPoint(q)}
          </option>
        ))}
      </select>
    </label>
  );
}

export default function EllipticLab() {
  const shared = useSharedParams();
  const { translate } = useI18n();
  const [mode, setMode] = useState<Mode>(() => shared.get('mode', 'add') as Mode);
  const [presetId, setPresetId] = useState(() => shared.get('preset', CURVE_PRESETS[0]?.id ?? ''));
  const [view, setView] = useState(() => shared.get('view', 'torus') as 'flat' | 'torus');
  const [pIdx, setPIdx] = useState(() => shared.get('p', 4));
  const [qIdx, setQIdx] = useState(() => shared.get('q', 6));
  const [gIdx, setGIdx] = useState(() => shared.get('g', 0));
  const [k, setK] = useState(() => shared.get('k', 5));
  const [d, setD] = useState('7');
  const [nonce, setNonce] = useState('11');
  const [message, setMessage] = useState(() => shared.get('message', 'Aýna → Merdan: 5 BTC'));
  const [checked, setChecked] = useState(() => shared.get('checked', 'Aýna → Merdan: 5 BTC'));

  const curve = useMemo(() => exploreCurve(presetId), [presetId]);
  const points = curve.ok ? curve.value.points : [];
  const order = curve.ok ? curve.value.order : 1;
  const clamp = (i: number) => Math.min(i, points.length - 1);
  const P = clamp(pIdx);
  const Q = clamp(qIdx);
  const G = clamp(gIdx);
  const kk = Math.min(k, order);

  const scalar = exploreScalar(presetId, G, kk);
  const scalarTrace = scalar.ok ? scalar.value.trace : [];
  // Hooks run before any early return; a new curve, G or k restarts the walkthrough.
  const stepper = useStepper(scalarTrace.length, {
    initial: shared.step ?? 'last',
    resetKey: `${presetId}:${G}:${kk}`,
  });
  useShareSnapshot(
    { mode, preset: presetId, view, p: pIdx, q: qIdx, g: gIdx, k, message, checked },
    mode === 'scalar' ? stepper.index : undefined,
  );

  if (!curve.ok) return <ErrorText message={curve.error} />;
  const { preset } = curve.value;

  const addition = exploreAddition(presetId, P, Q);
  const ecdsa = toyEcdsa(presetId, toInt(d), message, toInt(nonce), checked);

  const roles = new Map<string, PointRole>();
  const labels: { point: XY; text: string; role: PointRole }[] = [];
  const mark = (pt: PlainPoint | undefined, role: PointRole, text?: string) => {
    if (!pt) return;
    roles.set(pointKey(pt), role);
    if (text) labels.push({ point: pt, text, role });
  };
  let scene: Omit<TorusSceneProps, 'roles' | 'labels' | 'view'> = { p: preset.p, points };

  if (mode === 'add' && addition.ok) {
    const a = addition.value;
    mark(a.minusR, 'minusR', '−R');
    mark(a.P, 'P', a.kind === 'tangent' ? 'P = Q' : 'P');
    if (a.kind !== 'tangent') mark(a.Q, 'Q', 'Q');
    mark(a.R, 'R', 'R = P + Q');
    scene = {
      ...scene,
      line:
        a.lambda !== undefined && a.intercept !== undefined
          ? { lambda: a.lambda, intercept: a.intercept }
          : a.P
            ? { verticalX: a.P.x }
            : undefined,
    };
  }
  if (mode === 'scalar' && scalar.ok) {
    const s = scalar.value;
    s.orbit.forEach((pt) => mark(pt, 'orbit'));
    mark(s.G, 'G', 'G');
    const step = s.trace[stepper.index];
    mark(s.tracePoints[stepper.index], 'current', `${String(step?.state.scalar ?? s.k)}·G`);
    scene = { ...scene, orbit: s.orbit };
  }
  if (mode === 'ecdsa' && ecdsa.ok) {
    const e = ecdsa.value;
    mark(e.G, 'G', 'G');
    mark(e.R, 'R', 'R = k·G');
    mark(e.publicKey, 'pub', 'Q = d·G');
    if (e.verifyPoint) mark(e.verifyPoint, 'verify', 'u₁G + u₂Q');
  }

  return (
    <div className="lab-layout">
      <aside className="lab-panel">
        <div className="tabs" role="tablist" aria-label="Režim">
          {MODES.map(([id, label]) => (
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

        <label className="field">
          <span>Egri</span>
          <select aria-label="Egri" value={presetId} onChange={(e) => setPresetId(e.target.value)}>
            {CURVE_PRESETS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}: {c.note}
              </option>
            ))}
          </select>
        </label>
        <div className="tabs" role="group" aria-label="Görnüş">
          <button
            className={view === 'flat' ? 'tab is-active' : 'tab'}
            onClick={() => setView('flat')}
          >
            Tekiz 𝔽ₚ × 𝔽ₚ
          </button>
          <button
            className={view === 'torus' ? 'tab is-active' : 'tab'}
            onClick={() => setView('torus')}
          >
            Torus
          </button>
        </div>

        {mode === 'points' && (
          <section>
            <p className="formula" data-testid="result">
              {order} nokat (𝒪 bilen)
            </p>
            <p>
              Egriniň nokatlary hakyky sanlarda tekiz egri çyzyk emele getirýär, 𝔽
              <sub>{preset.p}</sub>-de bolsa tötänleýin ýaly ýaýran nokatlar bolýar. x we y ikisi
              hem {preset.p}-den soň <strong>dolanýar</strong>: kwadratyň çep we sag gyralaryny
              birleşdirseňiz silindr, ýokarky we aşaky gyralaryny hem birleşdirseňiz{' '}
              <strong>torus</strong> emele gelýär. "Tekiz" we "Torus" düwmelerini basyp görüň.
            </p>
            <p className="muted">
              Toparyň tertibi {order} ýönekeý san, şonuň üçin 𝒪-dan başga her nokat ähli toparyň
              generatory.
            </p>
          </section>
        )}

        {mode === 'add' && (
          <section>
            <div className="field-row">
              <PointSelect label="P" value={P} points={points} onChange={setPIdx} />
              <PointSelect label="Q" value={Q} points={points} onChange={setQIdx} />
            </div>
            {addition.ok ? (
              <>
                <p className="formula" data-testid="result">
                  {formatPoint(addition.value.P)} + {formatPoint(addition.value.Q)} ={' '}
                  {formatPoint(addition.value.R)}
                </p>
                <ol className="steps">
                  {addition.value.lines.map((l) => (
                    <li key={l}>{l}</li>
                  ))}
                </ol>
                <p className="muted">
                  P we Q nokatlaryndan geçýän çyzyk 𝔽ₚ-de torusyň daşyny aýlanýar. Egrini üçünji
                  gezek <strong>−R</strong> nokadynda kesýär, onuň şöhlelenmesi bolsa{' '}
                  <strong>R = P + Q</strong>.
                </p>
              </>
            ) : (
              <ErrorText message={addition.error} />
            )}
          </section>
        )}

        {mode === 'scalar' && (
          <section>
            <PointSelect label="G" value={G} points={points} onChange={setGIdx} />
            <label className="field">
              <span>
                k = <strong>{kk}</strong>
              </span>
              <input
                type="range"
                min={1}
                max={order}
                value={kk}
                aria-label="k"
                onChange={(e) => setK(Number(e.target.value))}
              />
            </label>
            {scalar.ok && (
              <>
                <p className="formula" data-testid="result">
                  {kk}·G = {formatPoint(scalar.value.result)}
                </p>
                <ChallengeCard
                  lab="elliptic-curves"
                  challenge={ELLIPTIC_CHALLENGE}
                  state={{ k: kk, result: scalar.value.result }}
                />
                <p className="muted">
                  k ikilikde: <code>{scalar.value.binary}</code>. "Iki esse we goş" (double-and-add)
                  usuly:
                </p>
                <StepThrough
                  stepper={stepper}
                  scrubLabel="Ädim"
                  caption={stepLabel(translate, scalar.value.trace[stepper.index])}
                  announcement={stepLabel(translate, scalar.value.trace[stepper.index])}
                />
                <StepStatePanel
                  step={scalar.value.trace[stepper.index]}
                  previous={scalar.value.trace[stepper.index - 1]}
                  label="Jemleýji nokat"
                />
                <ol className="steps" data-testid="scalar-steps">
                  {scalar.value.trace.map((st, i) => (
                    <li
                      key={st.id}
                      className={
                        i === stepper.index
                          ? 'is-current'
                          : i < stepper.index
                            ? 'is-done'
                            : undefined
                      }
                    >
                      {stepLabel(translate, st)}
                    </li>
                  ))}
                </ol>
                <p>
                  k-ny bilmek bilen <strong>k·G</strong>-ni çalt hasaplap bolýar. Ters mesele, ýagny
                  k·G-den <strong>k-ny tapmak</strong> (diskret logarifm), secp256k1-de ähli
                  kompýuterler bilen hem millionlarça ýyl dowam ederdi. Bitcoin-iň gizlin açarynyň
                  goragy şoňa daýanýar. k = {order} bolanda netije 𝒪.
                </p>
              </>
            )}
          </section>
        )}

        {mode === 'ecdsa' && (
          <section>
            <div className="field-row">
              <label className="field">
                <span>Gizlin açar d</span>
                <input inputMode="numeric" value={d} onChange={(e) => setD(e.target.value)} />
              </label>
              <label className="field">
                <span>Tötänleýin k</span>
                <input
                  inputMode="numeric"
                  value={nonce}
                  onChange={(e) => setNonce(e.target.value)}
                />
              </label>
            </div>
            <label className="field">
              <span>Gol çekilýän habar</span>
              <input value={message} onChange={(e) => setMessage(e.target.value)} />
            </label>
            <label className="field">
              <span>Barlanýan habar</span>
              <input value={checked} onChange={(e) => setChecked(e.target.value)} />
            </label>
            {ecdsa.ok ? (
              <>
                <ol className="steps">
                  <li>Açyk açar Q = d·G = {formatPoint(ecdsa.value.publicKey)}</li>
                  <li>
                    z = SHA-256(habar) mod n = {ecdsa.value.z}{' '}
                    <span className="muted">({ecdsa.value.zHex}…)</span>
                  </li>
                  <li>
                    R = k·G = {formatPoint(ecdsa.value.R)}, r = x mod n = {ecdsa.value.r}
                  </li>
                  <li>s = k⁻¹(z + r·d) mod n = {ecdsa.value.s}</li>
                  <li>
                    Barlag: u₁ = z·s⁻¹ = {ecdsa.value.u1}, u₂ = r·s⁻¹ = {ecdsa.value.u2}
                  </li>
                  <li>u₁G + u₂Q = {formatPoint(ecdsa.value.verifyPoint)}</li>
                </ol>
                <p className="formula" data-testid="result">
                  Gol (r, s) = ({ecdsa.value.r}, {ecdsa.value.s}):{' '}
                  {ecdsa.value.valid ? '✓ dogry' : '✗ nädogry'}
                </p>
                <p className="muted">
                  Barlanýan habary üýtgediň: z üýtgeýär we gol nädogry bolýar. Hakyky ulgamlarda k
                  hiç haçan gaýtadan ulanylmaýar (RFC 6979). Bir k bilen iki gol çekilse, gizlin
                  açary hasaplap tapyp bolýar (PlayStation 3-üň döwülmegi, 2010).
                </p>
                <p className="muted">
                  Bellik: bu ýerde n = {ecdsa.value.n} örän kiçi, şonuň üçin käwagt başga bir açar
                  hem şol goly "kabul edip" bilýär. secp256k1-de (n ≈ 2²⁵⁶) beýle ýagdaýyň
                  ähtimallygy ýok diýen ýaly.
                </p>
              </>
            ) : (
              <ErrorText message={ecdsa.error} />
            )}
          </section>
        )}

        <details className="why">
          <summary>Blokçeýnde näme üçin gerek?</summary>
          <p>
            Bitcoin we Ethereum geleşikleriniň goly secp256k1 egrisinde ECDSA (ýa-da Schnorr) bilen
            çekilýär. Gizlin açar bir san (d), açyk açar bolsa egriniň nokady (d·G). Q-dan d-ni
            tapmak üçin diskret logarifm meselesini çözmeli. Ony diňe ýeterlik uly kwant kompýuteri
            çözüp biler (<LabLink id="post-quantum" />
            ).
          </p>
        </details>
      </aside>

      <div className="lab-canvas" aria-label="Elliptik egriniň nokatlary torus üstünde">
        <TorusScene {...scene} roles={roles} labels={labels} view={view} />
      </div>
    </div>
  );
}
