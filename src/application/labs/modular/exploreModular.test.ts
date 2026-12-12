import {
  CLOCK_MAX,
  explainInverse,
  exploreInverses,
  explorePower,
  exploreReduction,
} from './exploreModular';

const value = <T>(r: { ok: boolean; value?: T; error?: string }): T => {
  if (!r.ok) throw new Error(r.error);
  return r.value as T;
};

describe('exploreReduction', () => {
  it('splits a into laps and remainder', () => {
    expect(value(exploreReduction(17, 5))).toMatchObject({
      quotient: 3,
      remainder: 2,
      equation: '17 = 3 · 5 + 2',
    });
  });

  it('wraps negative numbers backwards around the clock', () => {
    expect(value(exploreReduction(-3, 12))).toMatchObject({
      quotient: -1,
      remainder: 9,
      equation: '-3 = (-1) · 12 + 9',
    });
  });

  it.each([
    [5, 1, 'Modul (n)'],
    [5, CLOCK_MAX + 1, 'Modul (n)'],
    [1.5, 5, 'bitin'],
    [100_000, 5, 'aralygynda'],
  ])('rejects a=%s n=%s', (a, n, msg) => {
    const r = exploreReduction(a, n);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain(msg);
  });
});

describe('explorePower', () => {
  it('lists square and multiply moves for 3^13 mod 7', () => {
    const v = value(explorePower(3, 13, 7));
    expect(v.binary).toBe('1101');
    expect(v.moves.map((m) => m.kind)).toEqual([
      'start',
      'square',
      'multiply',
      'square',
      'multiply',
      'square',
      'square',
      'multiply',
    ]);
    expect(v.moves.at(-1)?.value).toBe(v.result);
    expect(v.result).toBe(3);
    expect(v.moves[2]?.label).toBe('1 · 3 mod 7 = 3');
  });

  it('shows how much faster square-and-multiply is', () => {
    const v = value(explorePower(2, 1_000_000, 13));
    expect(v.naiveMultiplications).toBe(999_999);
    expect(v.fastMultiplications).toBeLessThan(40);
  });

  it('handles exponent 0 and negative bases', () => {
    expect(value(explorePower(5, 0, 7))).toMatchObject({ binary: '0', result: 1 });
    expect(value(explorePower(-1, 3, 5)).result).toBe(4);
  });

  it('rejects invalid input', () => {
    expect(explorePower(2, -1, 7).ok).toBe(false);
    expect(explorePower(2, 3, 0).ok).toBe(false);
  });
});

describe('exploreInverses', () => {
  it('pairs every unit with its inverse for a prime modulus', () => {
    const v = value(exploreInverses(7));
    expect(v.pairs).toEqual([
      { a: 1, inverse: 1 },
      { a: 2, inverse: 4 },
      { a: 3, inverse: 5 },
      { a: 6, inverse: 6 },
    ]);
    expect(v.nonInvertible).toEqual([0]);
    expect(v).toMatchObject({ totient: 6, isField: true });
  });

  it('marks residues sharing a factor with n as non-invertible', () => {
    const v = value(exploreInverses(12));
    expect(v.nonInvertible).toEqual([0, 2, 3, 4, 6, 8, 9, 10]);
    expect(v).toMatchObject({ totient: 4, isField: false });
  });

  it('rejects an invalid modulus', () => {
    expect(exploreInverses(1).ok).toBe(false);
  });
});

describe('explainInverse', () => {
  it('shows Euclid’s steps and the inverse', () => {
    const v = value(explainInverse(3, 7));
    expect(v.lines[0]).toBe('7 = 2 · 3 + 1');
    expect(v.lines.at(-1)).toBe('EUBB(7, 3) = 1');
    expect(v.inverse).toBe(5);
  });

  it('reports no inverse when gcd > 1 or a = 0', () => {
    expect(value(explainInverse(4, 12)).inverse).toBeUndefined();
    expect(value(explainInverse(0, 7)).inverse).toBeUndefined();
  });

  it('rejects a outside [0, n)', () => {
    expect(explainInverse(7, 7).ok).toBe(false);
  });
});
