import { DomainError } from '../shared/DomainError';
import {
  addMod,
  extendedGcd,
  gcd,
  mod,
  modInverse,
  modPow,
  modPowTrace,
  mulMod,
  units,
} from './modular';

describe('mod', () => {
  it.each([
    [17n, 5n, 2n],
    [-1n, 5n, 4n],
    [-10n, 5n, 0n],
    [0n, 7n, 0n],
    [3n, 1n, 0n],
  ])('%s mod %s = %s', (a, n, r) => expect(mod(a, n)).toBe(r));

  it('rejects a non-positive modulus', () => {
    expect(() => mod(1n, 0n)).toThrow(DomainError);
    expect(() => mod(1n, -3n)).toThrow(DomainError);
  });

  it('addMod and mulMod reduce the result', () => {
    expect(addMod(5n, 4n, 7n)).toBe(2n);
    expect(mulMod(5n, 4n, 7n)).toBe(6n);
    expect(mulMod(-3n, 2n, 7n)).toBe(1n);
  });
});

describe('modPow', () => {
  const naive = (b: bigint, e: bigint, n: bigint) => {
    let r = mod(1n, n);
    for (let i = 0n; i < e; i++) r = mulMod(r, b, n);
    return r;
  };

  it('matches naive repeated multiplication for small inputs', () => {
    for (let n = 1n; n <= 13n; n++)
      for (let b = -3n; b <= 13n; b++)
        for (let e = 0n; e <= 20n; e++) expect(modPow(b, e, n)).toBe(naive(b, e, n));
  });

  it('obeys Fermat’s little theorem for a prime modulus', () => {
    const p = 1_000_000_007n;
    expect(modPow(123_456_789n, p - 1n, p)).toBe(1n);
  });

  it('handles cryptographic-size numbers', () => {
    const p = 2n ** 127n - 1n; // Mersenne prime
    expect(modPow(3n, p - 1n, p)).toBe(1n);
  });

  it('records one step per exponent bit, most significant first', () => {
    const { result, steps } = modPowTrace(3n, 13n, 7n); // 13 = 1101₂
    expect(steps.map((s) => s.bit)).toEqual([1, 1, 0, 1]);
    expect(steps.map((s) => s.afterMultiply)).toEqual([3n, 6n, 1n, 3n]);
    expect(steps[2]?.afterSquare).toBe(steps[2]?.afterMultiply);
    expect(result).toBe(3n);
  });

  it('returns 1 with no steps for exponent 0', () => {
    expect(modPowTrace(5n, 0n, 7n)).toEqual({ result: 1n, steps: [] });
  });

  it('rejects negative exponents', () => {
    expect(() => modPow(2n, -1n, 7n)).toThrow(DomainError);
  });
});

describe('extendedGcd', () => {
  it('returns Bézout coefficients', () => {
    for (let a = 0n; a <= 30n; a++)
      for (let b = 0n; b <= 30n; b++) {
        const { gcd: g, x, y } = extendedGcd(a, b);
        expect(a * x + b * y).toBe(g);
      }
  });

  it('records the division steps of Euclid’s algorithm', () => {
    const { gcd: g, steps } = extendedGcd(240n, 46n);
    expect(g).toBe(2n);
    expect(steps[0]).toEqual({ a: 240n, b: 46n, quotient: 5n, remainder: 10n });
    expect(steps.at(-1)?.remainder).toBe(0n);
  });

  it('rejects negative inputs; gcd() accepts them', () => {
    expect(() => extendedGcd(-4n, 6n)).toThrow(DomainError);
    expect(gcd(-4n, 6n)).toBe(2n);
    expect(gcd(12n, -18n)).toBe(6n);
  });
});

describe('modInverse', () => {
  it('satisfies a · a⁻¹ ≡ 1 for every unit, for n up to 60', () => {
    for (let n = 2n; n <= 60n; n++)
      for (let a = 0n; a < n; a++) {
        const inv = modInverse(a, n);
        if (gcd(a, n) === 1n) expect(mulMod(a, inv ?? 0n, n)).toBe(1n);
        else expect(inv).toBeUndefined();
      }
  });

  it('reduces negative inputs first', () => {
    expect(modInverse(-2n, 7n)).toBe(3n); // -2 ≡ 5, 5·3 = 15 ≡ 1
  });

  it('rejects modulus ≤ 1', () => {
    expect(() => modInverse(1n, 1n)).toThrow(DomainError);
  });
});

describe('units', () => {
  it.each([
    [2n, [1n]],
    [9n, [1n, 2n, 4n, 5n, 7n, 8n]],
    [12n, [1n, 5n, 7n, 11n]],
  ])('(ℤ/%snℤ)* = %s', (n, expected) => expect(units(n)).toEqual(expected));

  it('has p − 1 elements for a prime p', () => {
    expect(units(31n)).toHaveLength(30);
  });

  it('rejects modulus ≤ 1', () => {
    expect(() => units(1n)).toThrow(DomainError);
  });
});
