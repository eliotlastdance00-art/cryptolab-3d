import { eulerPolynomial, isPrime, smallestFactor } from './primes';

describe('primes', () => {
  it('lists the primes below 50', () => {
    const below50 = Array.from({ length: 50 }, (_, i) => BigInt(i)).filter(isPrime);
    expect(below50).toEqual([
      2n,
      3n,
      5n,
      7n,
      11n,
      13n,
      17n,
      19n,
      23n,
      29n,
      31n,
      37n,
      41n,
      43n,
      47n,
    ]);
  });

  it('is not fooled by negatives, 561 (a Carmichael number) or prime squares', () => {
    expect([-7n, 0n, 1n, 561n, 1681n].some(isPrime)).toBe(false);
    expect(smallestFactor(561n)).toBe(3n);
    expect(smallestFactor(1681n)).toBe(41n);
    expect(isPrime(2147483647n)).toBe(true); // 2³¹ − 1
  });

  it('finds the smallest factor, and it is always prime', () => {
    for (let n = 2n; n < 500n; n++) {
      const f = smallestFactor(n);
      expect(n % f).toBe(0n);
      expect(isPrime(f)).toBe(true);
      for (let d = 2n; d < f; d++) expect(n % d).not.toBe(0n);
    }
    expect(() => smallestFactor(1n)).toThrow('≥ 2');
  });

  it('Euler’s polynomial fails for the first time at n = 40', () => {
    for (let n = 0n; n < 40n; n++) expect(isPrime(eulerPolynomial(n)), `${n}`).toBe(true);
    expect(eulerPolynomial(40n)).toBe(41n * 41n);
  });
});
