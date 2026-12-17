import { integerSqrt, isSquare, sumOfOdds } from './squares';

describe('integerSqrt', () => {
  it('is the largest integer whose square fits, for small and huge n', () => {
    for (let n = 0n; n < 2000n; n++) {
      const r = integerSqrt(n);
      expect(r * r <= n && (r + 1n) ** 2n > n, `${n}`).toBe(true);
    }
    const big = 10n ** 40n + 7n;
    for (const n of [big * big - 1n, big * big, big * big + 1n]) {
      const r = integerSqrt(n);
      expect(r * r <= n && (r + 1n) ** 2n > n).toBe(true);
    }
    expect(() => integerSqrt(-1n)).toThrow('≥ 0');
  });

  it('tells squares from their neighbours', () => {
    expect([-4n, 0n, 1n, 2n, 1681n, 1682n].map(isSquare)).toEqual([
      false,
      true,
      true,
      false,
      true,
      false,
    ]);
  });
});

describe('sumOfOdds', () => {
  it('adds up to squares', () => {
    expect([0n, 1n, 2n, 3n, 100n].map(sumOfOdds)).toEqual([0n, 1n, 4n, 9n, 10_000n]);
  });
});
