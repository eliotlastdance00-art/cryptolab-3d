import { createHash } from 'node:crypto';
import { loadFixture } from '../../../tests/vectors/fixtures';
import {
  computePi,
  findInDecimals,
  floatPolygon,
  machinAfter,
  oddSeriesAfter,
  polygonBounds,
  sharedDecimals,
  toDecimal,
  type PiFormula,
} from './pi';

interface Row {
  decimals: number;
  digits?: string;
  sha256?: string;
  tail?: string;
}
const rows = loadFixture<Row>('pi-digits').vectors;
const formulas: PiFormula[] = ['machin', 'gauss'];

describe('computePi', () => {
  it.each(formulas)('%s gives the digits of OEIS and SymPy, cut and not rounded', (formula) => {
    for (const { decimals, digits } of rows.filter((r) => r.digits))
      expect(computePi(formula, decimals)).toBe(digits);
  });

  it.each(rows.filter((r) => r.sha256))(
    'is right to the last of $decimals decimals',
    (row) => {
      const pi = computePi('machin', row.decimals);
      expect(pi.slice(-20)).toBe(row.tail);
      expect(createHash('sha256').update(pi).digest('hex')).toBe(row.sha256);
    },
    60_000,
  );

  it('reports a growing share that ends near 1', () => {
    const shares: number[] = [];
    computePi('machin', 500, { onProgress: (share) => shares.push(share) });
    expect(shares).toEqual([...shares].sort((a, b) => a - b));
    expect(shares.at(-1)).toBeGreaterThan(0.99);
    expect(shares.at(-1)).toBeLessThanOrEqual(1);
  });

  it('goes wrong from one place on when a term is left out', () => {
    const at = (skipTerm: number) =>
      sharedDecimals(computePi('gauss', 1000), computePi('machin', 1000, { skipTerm }));
    expect(at(100)).toBeLessThan(at(200));
    expect(at(377)).toBe(527); // so the 528th is the first wrong one
  });

  it.each([0, -1, 1.5])('rejects %s decimals', (decimals) => {
    expect(() => computePi('machin', decimals)).toThrow('decimals');
  });
});

describe('polygonBounds', () => {
  it('contains Archimedes: 96 sides lie inside 223/71 and 22/7', () => {
    const { sides, lower, upper } = polygonBounds(4, 30);
    expect(sides).toBe(96n);
    expect(Number(lower)).toBeGreaterThan(223 / 71);
    expect(Number(upper)).toBeLessThan(22 / 7);
  });

  it('keeps π between the bounds at every step, with few places or many', () => {
    for (const places of [1, 5, 50]) {
      const pi = computePi('machin', places);
      for (let i = 0; i <= 60; i++) {
        const { lower, upper } = polygonBounds(i, places);
        // Same length, so text order is number order. `pi` is cut, so π itself is above it.
        expect(lower <= pi, `${places} ${i}`).toBe(true);
        expect(upper > pi, `${places} ${i}`).toBe(true);
      }
    }
  });

  it('rejects impossible input', () => {
    expect(() => polygonBounds(-1, 10)).toThrow();
    expect(() => polygonBounds(1, 0)).toThrow();
  });
});

describe('floatPolygon', () => {
  it('improves at first, then rounding destroys it', () => {
    const error = (i: number) => Math.abs(floatPolygon(i) - Math.PI);
    expect(error(10)).toBeLessThan(error(5));
    expect(error(20)).toBeGreaterThan(error(10));
    expect(floatPolygon(28)).toBe(0);
  });
});

describe('partial sums', () => {
  it('match the first terms added by hand', () => {
    expect(oddSeriesAfter(1, 5)).toBe('4.00000');
    expect(oddSeriesAfter(2, 5)).toBe('2.66667'); // 4 − 1.33333, which was cut
    expect(Number(machinAfter(1, 20))).toBeCloseTo(16 / 5 - 4 / 239, 12);
  });
});

describe('writing and searching decimals', () => {
  it('writes leading zeros and whole numbers', () => {
    expect(toDecimal(5n, 3)).toBe('0.005');
    expect(toDecimal(42n, 0)).toBe('42');
  });

  it('counts shared decimals only when the whole parts agree', () => {
    expect(sharedDecimals('3.1415', '3.1427')).toBe(2);
    expect(sharedDecimals('3.1415', '3.1415')).toBe(4);
    expect(sharedDecimals('4.1415', '3.1415')).toBe(0);
    expect(sharedDecimals('3', '3')).toBe(0);
  });

  it('finds a run by its place after the point', () => {
    const pi = computePi('machin', 1000);
    expect(findInDecimals(pi, '14')).toBe(1);
    expect(findInDecimals(pi, '999999')).toBe(762);
    expect(findInDecimals(pi, '3.1')).toBeUndefined();
    expect(findInDecimals(pi, '')).toBeUndefined();
  });
});
