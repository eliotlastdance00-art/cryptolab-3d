import {
  attackCurve,
  CURVE_CONFIRMATIONS,
  exploreAttack,
  MAX_RACE_CONFIRMATIONS,
  RACE_GIVE_UP_MARGIN,
  safetyTable,
  simulateAttacks,
  startRaceSession,
  stepRace,
  type RaceSession,
} from './exploreConsensus';

const value = <T>(r: { ok: true; value: T } | { ok: false; error: string }): T => {
  if (!r.ok) throw new Error(r.error);
  return r.value;
};

describe('exploreAttack', () => {
  it('reports both models, the catch-up chance and the safe confirmation count', () => {
    const v = value(exploreAttack(0.1, 6));
    expect(v.nakamoto).toBeCloseTo(0.0002428, 7);
    expect(v.exact).toBeGreaterThan(0);
    expect(v.catchUp).toBeCloseTo((1 / 9) ** 6, 12);
    expect(v.safeConfirmations).toBe(6);
    expect(v.majority).toBe(false);
  });

  it('a majority attacker always wins and no z is safe', () => {
    const v = value(exploreAttack(0.51, 30));
    expect(v).toMatchObject({ exact: 1, nakamoto: 1, majority: true });
    expect(v.safeConfirmations).toBeUndefined();
  });

  it.each([
    [0, 1],
    [0.61, 1],
    [Number.NaN, 1],
    [0.2, -1],
    [0.2, 31],
    [0.2, 2.5],
  ])('rejects q=%s z=%s with a Turkmen message', (q, z) => {
    const r = exploreAttack(q, z);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/bolmaly/);
  });
});

describe('attackCurve and safetyTable', () => {
  it('covers z = 0…30 and starts at certainty', () => {
    const curve = value(attackCurve(0.25));
    expect(curve).toHaveLength(CURVE_CONFIRMATIONS + 1);
    expect(curve[0]).toEqual({ z: 0, exact: 1, nakamoto: 1 });
    expect(attackCurve(0.9).ok).toBe(false);
  });

  it('reproduces the whitepaper column and adds the exact one', () => {
    const rows = safetyTable();
    expect(rows.map((r) => r.nakamoto)).toEqual([5, 8, 11, 15, 24, 41, 89, 340]);
    rows.forEach((r) => expect(r.exact).toBeGreaterThanOrEqual(r.nakamoto));
  });
});

describe('race session', () => {
  const run = (s: RaceSession) => {
    let cur = s;
    for (let i = 0; i < 10_000 && cur.race.outcome === 'running'; i++) cur = stepRace(cur);
    return cur;
  };

  it('is reproducible from a seed and ends', () => {
    const a = run(value(startRaceSession(0.3, 3, 9)));
    const b = run(value(startRaceSession(0.3, 3, 9)));
    expect(a.race.blocks).toEqual(b.race.blocks);
    expect(a.race.outcome).not.toBe('running');
    expect(stepRace(a)).toBe(a);
    expect(a.race.giveUpDeficit).toBe(3 + RACE_GIVE_UP_MARGIN);
  });

  it('a strong attacker wins some races and loses others across seeds', () => {
    const outcomes = new Set(
      Array.from(
        { length: 40 },
        (_, seed) => run(value(startRaceSession(0.4, 2, seed))).race.outcome,
      ),
    );
    expect(outcomes).toEqual(new Set(['attacker-wins', 'honest-wins']));
  });

  it('validates its input', () => {
    expect(startRaceSession(0.3, MAX_RACE_CONFIRMATIONS + 1, 0).ok).toBe(false);
    expect(startRaceSession(0.7, 2, 0).ok).toBe(false);
  });
});

describe('simulateAttacks', () => {
  it('lands within four standard errors of the exact probability', () => {
    const v = value(simulateAttacks(0.3, 3, 4000, 1));
    expect(v.wins).toBe(Math.round(v.rate * v.trials));
    expect(Math.abs(v.rate - v.exact)).toBeLessThan(4 * v.standardError);
  });

  it('short-circuits a majority attacker', () => {
    expect(value(simulateAttacks(0.55, 6, 100))).toMatchObject({
      rate: 1,
      wins: 100,
      standardError: 0,
    });
  });

  it('validates the trial count and parameters', () => {
    expect(simulateAttacks(0.3, 3, 99).ok).toBe(false);
    expect(simulateAttacks(0.3, 3, 5001).ok).toBe(false);
    expect(simulateAttacks(0.3, 3, 100.5).ok).toBe(false);
    expect(simulateAttacks(0.3, 13, 100).ok).toBe(false);
  });
});
