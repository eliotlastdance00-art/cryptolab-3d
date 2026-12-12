import { createRandom, randomStep } from '../shared/random';
import {
  catchUpProbability,
  confirmationsNeeded,
  exactProbability,
  nakamotoProbability,
} from './probability';
import { addBlock, minerFor, simulateAttack, startRace } from './race';

describe('nakamotoProbability: matches the whitepaper (§11) tables', () => {
  it.each([
    [0.1, 0, 1.0],
    [0.1, 1, 0.2045873],
    [0.1, 2, 0.0509779],
    [0.1, 3, 0.0131722],
    [0.1, 4, 0.0034552],
    [0.1, 5, 0.0009137],
    [0.1, 6, 0.0002428],
    [0.1, 7, 0.0000647],
    [0.1, 8, 0.0000173],
    [0.1, 9, 0.0000046],
    [0.1, 10, 0.0000012],
    [0.3, 5, 0.1773523],
    [0.3, 10, 0.0416605],
    [0.3, 15, 0.0101008],
    [0.3, 20, 0.0024804],
    [0.3, 25, 0.0006132],
    [0.3, 30, 0.0001522],
    [0.3, 35, 0.0000379],
    [0.3, 40, 0.0000095],
    [0.3, 45, 0.0000024],
    [0.3, 50, 0.0000006],
  ])('q=%s z=%s → %s', (q, z, expected) => {
    expect(nakamotoProbability(q, z)).toBeCloseTo(expected, 7);
  });

  it.each([
    [0.1, 5],
    [0.15, 8],
    [0.2, 11],
    [0.25, 15],
    [0.3, 24],
    [0.35, 41],
    [0.4, 89],
    [0.45, 340],
  ])('needs z for P < 0.1%%: q=%s → z=%s', (q, z) => {
    expect(confirmationsNeeded(q, 0.001, nakamotoProbability)).toBe(z);
  });
});

describe('exactProbability (negative binomial)', () => {
  /** Reference: the closed form with cancellation, fine for small z. */
  const closedForm = (q: number, z: number) => {
    const p = 1 - q;
    let s = 0;
    let binom = 1;
    for (let k = 0; k < z; k++) {
      if (k > 0) binom = (binom * (k + z - 1)) / k;
      s += (p ** z * q ** k - q ** z * p ** k) * binom;
    }
    return 1 - s;
  };

  it.each([0.05, 0.1, 0.25, 0.4, 0.49])('agrees with the closed form for q=%s', (q) => {
    for (let z = 1; z <= 12; z++) expect(exactProbability(q, z)).toBeCloseTo(closedForm(q, z), 12);
  });

  it('is 2q for one confirmation', () => {
    expect(exactProbability(0.1, 1)).toBeCloseTo(0.2, 14);
    expect(exactProbability(0.3, 1)).toBeCloseTo(0.6, 14);
  });

  it('keeps relative precision far below 1 − Σ cancellation', () => {
    const tiny = exactProbability(0.1, 60);
    expect(tiny).toBeGreaterThan(0);
    expect(tiny).toBeLessThan(1e-20);
    expect(exactProbability(0.1, 61) / tiny).toBeGreaterThan(0.1);
    expect(exactProbability(0.45, 1000)).toBeGreaterThan(0);
  });

  it('decreases with z and increases with q', () => {
    for (let z = 1; z < 30; z++)
      expect(exactProbability(0.3, z + 1)).toBeLessThan(exactProbability(0.3, z));
    expect(exactProbability(0.2, 6)).toBeLessThan(exactProbability(0.25, 6));
  });

  it('needs more confirmations than Nakamoto predicts for strong attackers', () => {
    expect(confirmationsNeeded(0.1, 0.001)).toBe(6);
    expect(confirmationsNeeded(0.3, 0.001)).toBeGreaterThan(24);
  });
});

describe('edge cases shared by every model', () => {
  const models = [catchUpProbability, nakamotoProbability, exactProbability];

  it.each(models.map((m) => [m.name, m] as const))(
    '%s: q ≥ ½ or z = 0 always succeeds',
    (_, model) => {
      expect(model(0.5, 10)).toBe(1);
      expect(model(0.7, 3)).toBe(1);
      expect(model(1, 100)).toBe(1);
      expect(model(0.2, 0)).toBe(1);
    },
  );

  it('a powerless attacker never wins after one confirmation', () => {
    expect(nakamotoProbability(0, 3)).toBe(0);
    expect(exactProbability(0, 3)).toBe(0);
    expect(catchUpProbability(0, 3)).toBe(0);
  });

  it('catch-up is (q/p)^z', () => {
    expect(catchUpProbability(0.25, 3)).toBeCloseTo(1 / 27, 14);
  });

  it.each([
    [-0.1, 1],
    [1.1, 1],
    [Number.NaN, 1],
    [0.2, -1],
    [0.2, 1.5],
    [0.2, 1001],
  ])('rejects q=%s z=%s', (q, z) => {
    for (const model of models) expect(() => model(q, z)).toThrow();
  });

  it('confirmationsNeeded validates risk and gives up when q ≥ ½', () => {
    expect(() => confirmationsNeeded(0.1, 0)).toThrow();
    expect(() => confirmationsNeeded(0.1, 1)).toThrow();
    expect(confirmationsNeeded(0.5, 0.001)).toBeUndefined();
    expect(confirmationsNeeded(0.499, 1e-300)).toBeUndefined();
  });
});

describe('race', () => {
  it('waits for z confirmations before the attacker may publish', () => {
    let r = startRace(2, 5);
    r = addBlock(r, 'attacker');
    r = addBlock(r, 'honest');
    expect(r.outcome).toBe('running');
    r = addBlock(r, 'honest');
    expect(r).toMatchObject({ honest: 2, attacker: 1, outcome: 'running' });
    r = addBlock(r, 'attacker');
    expect(r.outcome).toBe('attacker-wins');
    expect(r.blocks).toEqual(['attacker', 'honest', 'honest', 'attacker']);
    expect(addBlock(r, 'honest')).toBe(r);
  });

  it('an attacker already ahead wins the moment z is reached', () => {
    let r = startRace(1, 3);
    r = addBlock(addBlock(r, 'attacker'), 'attacker');
    expect(r.outcome).toBe('running');
    expect(addBlock(r, 'honest').outcome).toBe('attacker-wins');
  });

  it('the attacker gives up after falling giveUpDeficit behind', () => {
    let r = startRace(1, 3);
    for (let i = 0; i < 3; i++) r = addBlock(r, 'honest');
    expect(r.outcome).toBe('honest-wins');
  });

  it('zero confirmations are an instant double spend', () => {
    expect(startRace(0, 1).outcome).toBe('attacker-wins');
  });

  it('validates its parameters', () => {
    expect(() => startRace(-1, 3)).toThrow();
    expect(() => startRace(3, 3)).toThrow();
    expect(() => simulateAttack(0.1, 3, 3, Math.random)).toThrow();
  });

  it('assigns blocks by hash share', () => {
    expect(minerFor(0.3, 0.29)).toBe('attacker');
    expect(minerFor(0.3, 0.3)).toBe('honest');
  });

  it.each([
    [0.1, 2],
    [0.3, 4],
    [0.45, 3],
  ])('Monte Carlo agrees with the exact formula: q=%s z=%s', (q, z) => {
    const random = createRandom(42);
    const trials = 20_000;
    let wins = 0;
    for (let i = 0; i < trials; i++) if (simulateAttack(q, z, z + 80, random)) wins++;
    const exact = exactProbability(q, z);
    const sigma = Math.sqrt((exact * (1 - exact)) / trials);
    expect(Math.abs(wins / trials - exact)).toBeLessThan(4 * sigma);
  });
});

describe('random', () => {
  it('is deterministic, uniform-ish and pure', () => {
    const a = createRandom(7);
    const b = createRandom(7);
    const xs = Array.from({ length: 1000 }, () => a());
    expect(xs).toEqual(Array.from({ length: 1000 }, () => b()));
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...xs)).toBeLessThan(1);
    expect(xs.reduce((s, x) => s + x, 0) / xs.length).toBeCloseTo(0.5, 1);
    expect(randomStep(7)).toEqual(randomStep(7));
    expect(randomStep(7).state).not.toBe(7);
  });
});
