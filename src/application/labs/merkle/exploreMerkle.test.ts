import {
  DEFAULT_TRANSACTIONS,
  detectTampering,
  exploreMerkle,
  MAX_TRANSACTION_LENGTH,
  MAX_TRANSACTIONS,
  proveInclusion,
} from './exploreMerkle';

const value = <T>(r: { ok: boolean; value?: T; error?: string }): T => {
  if (!r.ok) throw new Error(r.error);
  return r.value as T;
};

describe('exploreMerkle', () => {
  it('lays out levels, leaves with labels and inner nodes with children', () => {
    const v = value(exploreMerkle(DEFAULT_TRANSACTIONS));
    expect(v.leafCount).toBe(6);
    expect(v.depth).toBe(3);
    expect(v.nodes).toHaveLength(6 + 3 + 2 + 1);
    expect(v.nodes[0]).toMatchObject({ id: '0:0', label: DEFAULT_TRANSACTIONS[0], children: [] });
    expect(v.nodes.find((n) => n.id === '2:1')?.children).toEqual(['1:2']); // promoted
    expect(v.nodes.at(-1)?.hash).toBe(v.root);
    expect(v.nodes[0]?.shortHash).toHaveLength(6);
  });

  it.each([
    [[], 'sany'],
    [Array(MAX_TRANSACTIONS + 1).fill('x'), 'sany'],
    [['ok', 'x'.repeat(MAX_TRANSACTION_LENGTH + 1)], '№2'],
  ])('rejects invalid input %#', (txs, msg) => {
    const r = exploreMerkle(txs);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain(msg);
  });
});

describe('detectTampering', () => {
  it('reports nothing for identical lists', () => {
    expect(value(detectTampering(DEFAULT_TRANSACTIONS, DEFAULT_TRANSACTIONS))).toMatchObject({
      changed: [],
      rootChanged: false,
    });
  });

  it('marks the path from the edited leaf to the root', () => {
    const edited = [...DEFAULT_TRANSACTIONS];
    edited[1] = 'Merdan → Leýli: 200 BTC';
    const v = value(detectTampering(DEFAULT_TRANSACTIONS, edited));
    expect(v.changed).toEqual(['0:1', '1:0', '2:0', '3:0']);
    expect(v.rootChanged).toBe(true);
  });

  it('requires equal counts and valid input', () => {
    expect(detectTampering(['a'], ['a', 'b']).ok).toBe(false);
    expect(detectTampering([], []).ok).toBe(false);
  });
});

describe('proveInclusion', () => {
  const root = value(exploreMerkle(DEFAULT_TRANSACTIONS)).root;

  it('builds a short proof that verifies', () => {
    const v = value(proveInclusion(DEFAULT_TRANSACTIONS, 2, root));
    expect(v.pathIds).toEqual(['0:2', '1:1', '2:0', '3:0']);
    expect(v.steps.map((s) => s.siblingId)).toEqual(['0:3', '1:0', '2:1']);
    expect(v.steps.map((s) => s.side)).toEqual(['right', 'left', 'right']);
    expect(v).toMatchObject({
      validAgainstCurrent: true,
      validAgainstPublished: true,
      proofSize: 3,
    });
    expect(v.steps[0]?.formula).toMatch(/^H\(01 ‖ [0-9a-f]{6} ‖ [0-9a-f]{6}\) = [0-9a-f]{6}$/);
  });

  it('a tampered transaction no longer matches the published root', () => {
    const edited = [...DEFAULT_TRANSACTIONS];
    edited[2] = 'Leýli → Serdar: 100 BTC';
    const v = value(proveInclusion(edited, 2, root));
    expect(v.validAgainstCurrent).toBe(true);
    expect(v.validAgainstPublished).toBe(false);
  });

  it('rejects a bad index or input', () => {
    expect(proveInclusion(DEFAULT_TRANSACTIONS, 6, root).ok).toBe(false);
    expect(proveInclusion([], 0, root).ok).toBe(false);
  });
});
