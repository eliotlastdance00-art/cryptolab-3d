import {
  buildChain,
  CHAIN_BITS,
  continueMining,
  DEFAULT_CHAIN_DATA,
  editBlock,
  exploreDifficulty,
  MAX_DARTS,
  remineBlock,
  runExperiment,
  startMining,
  validateChain,
  type MiningState,
} from './explorePow';

const value = <T>(r: { ok: boolean; value?: T; error?: string }): T => {
  if (!r.ok) throw new Error(r.error);
  return r.value as T;
};

describe('exploreDifficulty', () => {
  it('derives expected attempts and confidence levels', () => {
    const d = value(exploreDifficulty(10));
    expect(d.expectedAttempts).toBe(1024);
    expect(d.withinExpected).toBeCloseTo(0.632, 2);
    expect(d.attemptsFor99).toBeGreaterThan(4 * 1024);
    expect(d.attemptsFor99).toBeLessThan(5 * 1024);
  });

  it('rejects out-of-range difficulty', () => {
    expect(exploreDifficulty(0).ok).toBe(false);
    expect(exploreDifficulty(25).ok).toBe(false);
  });
});

describe('mining session', () => {
  it('mines in chunks until a valid nonce is found, then stops', () => {
    let s: MiningState = value(startMining('Aýna → Merdan: 5 BTC', 10));
    while (!s.found) s = continueMining(s, 300);
    expect(s.found.hash.startsWith('00')).toBe(true);
    expect(s.attempts).toBe(s.found.nonce + 1);
    expect(s.bestZeroBits).toBeGreaterThanOrEqual(10);
    expect(continueMining(s, 300)).toBe(s);
  });

  it('records darts with their zero bits, capped', () => {
    let s = value(startMining('x', 24));
    s = continueMining(s, 400);
    s = continueMining(s, 400);
    expect(s.darts).toHaveLength(MAX_DARTS);
    expect(s.darts.every((d) => d.angle >= 0 && d.angle < 1)).toBe(true);
    expect(s.bestHash).toHaveLength(64);
  });

  it('keeps the best hash when a later chunk is worse', () => {
    let s = value(startMining('y', 24));
    s = continueMining(s, 2000);
    const best = s.bestZeroBits;
    s = continueMining(s, 1);
    expect(s.bestZeroBits).toBeGreaterThanOrEqual(best);
  });

  it('validates input', () => {
    expect(startMining('x', 0).ok).toBe(false);
    expect(startMining('x'.repeat(201), 8).ok).toBe(false);
  });
});

describe('chain', () => {
  const chain = buildChain(DEFAULT_CHAIN_DATA);

  it('builds a fully valid, linked chain', () => {
    const v = validateChain(chain);
    expect(v.every((b) => b.valid)).toBe(true);
    expect(v.every((b) => b.zeroBits >= CHAIN_BITS)).toBe(true);
    expect(v[0]?.prevHash).toBe('0'.repeat(64));
    expect(v[2]?.prevHash).toBe(v[1]?.hash);
  });

  it('editing a block breaks it and every block after it', () => {
    const v = validateChain(editBlock(chain, 1, 'Aýna → Merdan: 500 BTC'));
    expect(v.map((b) => b.valid)).toEqual([true, false, false, false]);
    expect(v[1]?.meetsDifficulty).toBe(false);
    expect(v[2]?.linked).toBe(false);
  });

  it('re-mining repairs one block at a time, in order', () => {
    let c = editBlock(chain, 1, 'Aýna → Merdan: 500 BTC');
    c = remineBlock(c, 1);
    expect(validateChain(c).map((b) => b.valid)).toEqual([true, true, false, false]);
    c = remineBlock(remineBlock(c, 2), 3);
    expect(validateChain(c).every((b) => b.valid)).toBe(true);
  });

  it('re-mining the genesis block links it to the zero hash', () => {
    const c = remineBlock(editBlock(chain, 0, 'Genezis: 51 BTC'), 0);
    expect(validateChain(c)[0]?.valid).toBe(true);
  });
});

describe('runExperiment', () => {
  it('matches the geometric distribution', () => {
    const e = value(runExperiment(6, 300));
    expect(e.theoreticalMean).toBe(64);
    expect(e.mean).toBeGreaterThan(64 * 0.75);
    expect(e.mean).toBeLessThan(64 * 1.25);
    expect(e.bins).toHaveLength(16);
    expect(e.bins.reduce((s, b) => s + b.observed, 0)).toBe(300);
    expect(e.bins.reduce((s, b) => s + b.expected, 0)).toBeCloseTo(300, 6);
    expect(e.bins[0]!.observed).toBeGreaterThan(e.bins[8]!.observed); // decays
    expect(e.bins.at(-1)?.to).toBe(Number.POSITIVE_INFINITY);
  });

  it('validates input', () => {
    expect(runExperiment(9, 100).ok).toBe(false);
    expect(runExperiment(4, 5).ok).toBe(false);
  });
});
