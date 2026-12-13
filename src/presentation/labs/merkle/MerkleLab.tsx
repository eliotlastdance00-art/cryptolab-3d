import { useMemo, useState } from 'react';
import {
  DEFAULT_TRANSACTIONS,
  detectTampering,
  exploreMerkle,
  MAX_TRANSACTION_LENGTH,
  MAX_TRANSACTIONS,
  MIN_TRANSACTIONS,
  proveInclusion,
} from '@application/index';
import { useSharedParams, useShareSnapshot } from '../../share/SharedState';
import TreeScene, { type NodeRole } from '../../scenes/TreeScene';

type Mode = 'tamper' | 'proof';

export default function MerkleLab() {
  const shared = useSharedParams();
  const [mode, setMode] = useState<Mode>(() => shared.get('mode', 'tamper') as Mode);
  const [published, setPublished] = useState<readonly string[]>(() =>
    shared.get('published', DEFAULT_TRANSACTIONS),
  );
  const [txs, setTxs] = useState<readonly string[]>(() => shared.get('txs', DEFAULT_TRANSACTIONS));
  const [selected, setSelected] = useState(() => shared.get('selected', 2));
  useShareSnapshot({ mode, published, txs, selected });

  const tree = useMemo(() => exploreMerkle(txs), [txs]);
  const publishedRoot = useMemo(() => {
    const r = exploreMerkle(published);
    return r.ok ? r.value.root : '';
  }, [published]);
  const tamper = useMemo(() => detectTampering(published, txs), [published, txs]);
  const leaf = Math.min(selected, txs.length - 1);
  const proof = useMemo(() => proveInclusion(txs, leaf, publishedRoot), [txs, leaf, publishedRoot]);

  const roles = useMemo(() => {
    const m = new Map<string, NodeRole>();
    if (mode === 'tamper' && tamper.ok) tamper.value.changed.forEach((id) => m.set(id, 'changed'));
    if (mode === 'proof' && proof.ok) {
      proof.value.pathIds.forEach((id) => m.set(id, 'path'));
      proof.value.steps.forEach((s) => m.set(s.siblingId, 'sibling'));
      m.set(`0:${leaf}`, 'selected');
    }
    return m;
  }, [mode, tamper, proof, leaf]);

  const edit = (i: number, text: string) => setTxs(txs.map((t, j) => (j === i ? text : t)));
  const resize = (next: readonly string[]) => {
    setPublished(next);
    setTxs(next);
  };

  return (
    <div className="lab-layout">
      <aside className="lab-panel">
        <div className="tabs" role="tablist" aria-label="Režim">
          {(
            [
              ['tamper', 'Üýtgetmek'],
              ['proof', 'Subutnama'],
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

        <ol className="tx-list">
          {txs.map((t, i) => (
            <li key={i} className={mode === 'proof' && i === leaf ? 'is-selected' : undefined}>
              <input
                aria-label={`Geleşik ${i + 1}`}
                value={t}
                maxLength={MAX_TRANSACTION_LENGTH}
                onChange={(e) => edit(i, e.target.value)}
                onFocus={() => setSelected(i)}
              />
            </li>
          ))}
        </ol>
        <div className="stepper">
          <button
            disabled={txs.length >= MAX_TRANSACTIONS}
            onClick={() => resize([...published, `Täze geleşik ${published.length + 1}`])}
          >
            + Goş
          </button>
          <button
            disabled={txs.length <= MIN_TRANSACTIONS}
            onClick={() => resize(published.slice(0, -1))}
          >
            − Aýyr
          </button>
          <button onClick={() => resize(DEFAULT_TRANSACTIONS)}>Asyl ýagdaý</button>
        </div>

        {!tree.ok && (
          <p className="error" role="alert">
            {tree.error}
          </p>
        )}

        {mode === 'tamper' && tree.ok && tamper.ok && (
          <section>
            <p className="muted">Çap edilen kök (blok sözbaşynda):</p>
            <code className="hex">{publishedRoot}</code>
            <p className="muted">Häzirki kök:</p>
            <code className={tamper.value.rootChanged ? 'hex hex-diff' : 'hex'}>
              {tree.value.root}
            </code>
            <p className="formula" data-testid="result">
              {tamper.value.rootChanged
                ? `⚠ ${tamper.value.changed.length} düwün üýtgedi: kök gabat gelmeýär`
                : '✓ Kök gabat gelýär'}
            </p>
            <p>
              Bir geleşigi üýtgediň. Ýaprakdan köke çenli ýol <strong>mämişi</strong> bolýar. Blok
              sözbaşyndaky kök bilen deňeşdirilende ýalan derrew ýüze çykýar.
            </p>
            {tamper.value.rootChanged && (
              <button className="tab" onClick={() => setPublished(txs)}>
                Täze köki çap et
              </button>
            )}
          </section>
        )}

        {mode === 'proof' && proof.ok && (
          <section>
            <p>
              <strong>Geleşik №{leaf + 1}</strong> blokda bar diýip subut etmek üçin diňe{' '}
              <strong>{proof.value.proofSize}</strong> hash gerek (ähli {proof.value.leafCount}{' '}
              geleşigiň ýerine). 3D-de bir ýapragy basyp saýlap bilersiňiz.
            </p>
            <ol className="steps">
              <li>Ýaprak: H(00 ‖ geleşik) = {proof.value.leafShort}</li>
              {proof.value.steps.map((s) => (
                <li key={s.siblingId}>
                  {s.formula}{' '}
                  <span className="muted">(dogan {s.side === 'left' ? 'çepde' : 'sagda'})</span>
                </li>
              ))}
            </ol>
            <p
              className={proof.value.validAgainstPublished ? 'verify ok' : 'verify'}
              data-testid="result"
            >
              {proof.value.validAgainstPublished
                ? '✓ Çap edilen köke gabat gelýär: geleşik blokda bar'
                : '✗ Çap edilen köke gabat gelmeýär: geleşik üýtgedilipdir'}
            </p>
            <p className="muted">
              1 000 000 geleşikli blok üçin hem bary-ýogy 20 hash gerek: log₂(1 000 000) ≈ 20. Ýeňil
              walýetler (SPV) şeýle işleýär.
            </p>
          </section>
        )}

        <details className="why">
          <summary>Blokçeýnde näme üçin gerek?</summary>
          <p>
            Her Bitcoin blogynyň sözbaşynda ähli geleşikleriň Merkle köki saklanýar. Şonuň üçin bir
            geleşigi üýtgetmek köki, kök bolsa blogyň hash-yny üýtgedýär. Telefondaky walýet ähli
            blogy ýüklemän, diňe subutnamany barlaýar.
          </p>
        </details>
      </aside>

      <div className="lab-canvas" aria-label="3D Merkle agajy">
        {tree.ok && (
          <TreeScene
            nodes={tree.value.nodes}
            depth={tree.value.depth}
            roles={roles}
            onSelectLeaf={(i) => {
              setSelected(i);
              setMode('proof');
            }}
          />
        )}
        <p className="canvas-legend">
          {mode === 'tamper' ? (
            <>
              <span className="swatch diff" /> üýtgedilen ýol
            </>
          ) : (
            <>
              <span className="swatch one" /> ýol <span className="swatch sib" /> subutnamadaky
              doganlar
            </>
          )}
        </p>
      </div>
    </div>
  );
}
