import { invariant } from '../shared/DomainError';
import { integerSqrt } from './squares';

/**
 * Numbers are kept as integers: x stands for x / 10^places. Each division
 * loses less than one unit of the last place, so a few spare places absorb it.
 */
const unit = (places: number): bigint => 10n ** BigInt(places);

const ceilDiv = (a: bigint, b: bigint): bigint => (a + b - 1n) / b;
const ceilSqrt = (n: bigint): bigint => {
  const root = integerSqrt(n);
  return root * root === n ? root : root + 1n;
};

/** Writes x / 10^places with all its decimals: "3.14159". */
export function toDecimal(x: bigint, places: number): string {
  const digits = x.toString().padStart(places + 1, '0');
  return places === 0 ? digits : `${digits.slice(0, -places)}.${digits.slice(-places)}`;
}

/** How many decimals two numbers written in full share before they first differ. */
export function sharedDecimals(a: string, b: string): number {
  const point = a.indexOf('.');
  if (point < 0 || a.slice(0, point + 1) !== b.slice(0, point + 1)) return 0;
  let i = point + 1;
  while (i < a.length && a[i] === b[i]) i++;
  return i - point - 1;
}

export interface PolygonBounds {
  readonly sides: bigint;
  /** Perimeter ÷ diameter of the polygon inside the circle: always below π. */
  readonly lower: string;
  /** The same for the polygon outside the circle: always above π. */
  readonly upper: string;
}

/**
 * Archimedes: squeeze π between a polygon inside the circle and one outside.
 * With c = cot(π/n), doubling the sides turns c into c + √(c² + 1); the outer
 * polygon gives n/c and the inner one n/√(c² + 1). Two copies of c are kept,
 * one always rounded down and one up, so the bounds hold exactly, not nearly.
 */
export function polygonBounds(doublings: number, places: number): PolygonBounds {
  invariant(doublings >= 0 && places > 0, 'doublings must be ≥ 0 and places > 0');
  const one = unit(places);
  const square = one * one;
  let sides = 6n;
  let low = integerSqrt(3n * square);
  let high = ceilSqrt(3n * square);
  for (let i = 0; i < doublings; i++) {
    low += integerSqrt(low * low + square);
    high += ceilSqrt(high * high + square);
    sides *= 2n;
  }
  return {
    sides,
    lower: toDecimal((sides * square) / ceilSqrt(high * high + square), places),
    upper: toDecimal(ceilDiv(sides * square, low), places),
  };
}

/**
 * The inner polygon again, on ordinary computer numbers (about 16 digits): a
 * side s becomes √(2 − √(4 − s²)). Correct algebra, but for a short side it
 * subtracts two nearly equal numbers, and the few digits that differ are lost.
 */
export function floatPolygon(doublings: number): number {
  let sides = 6;
  let side = 1;
  for (let i = 0; i < doublings; i++) {
    side = Math.sqrt(2 - Math.sqrt(4 - side * side));
    sides *= 2;
  }
  return (sides * side) / 2;
}

/** π = Σ times · arctan(1 / inverse). */
export type ArctanFormula = readonly { readonly times: bigint; readonly inverse: bigint }[];

export const PI_FORMULAS = {
  /** J. Machin, 1706. */
  machin: [
    { times: 16n, inverse: 5n },
    { times: -4n, inverse: 239n },
  ],
  gauss: [
    { times: 48n, inverse: 18n },
    { times: 32n, inverse: 57n },
    { times: -20n, inverse: 239n },
  ],
} as const satisfies Record<string, ArctanFormula>;
export type PiFormula = keyof typeof PI_FORMULAS;

interface ArctanOptions {
  /** Stop after this many terms instead of when they reach zero. */
  readonly terms?: number;
  /** Leave this term out (from 1): a deliberate mistake. */
  readonly skip?: number | undefined;
  readonly onTerm?: () => void;
}

/** arctan(1/q) = 1/q − 1/(3q³) + 1/(5q⁵) − …, scaled by `one`. */
function arctanInverse(q: bigint, one: bigint, options: ArctanOptions = {}): bigint {
  const { terms = Infinity, skip, onTerm } = options;
  const q2 = q * q;
  let power = one / q;
  let sum = 0n;
  for (let k = 1; k <= terms && power > 0n; k++) {
    const term = power / BigInt(2 * k - 1);
    if (k !== skip) sum += k % 2 === 1 ? term : -term;
    onTerm?.();
    power /= q2;
  }
  return sum;
}

/** More than the rounding of every term together can reach, for up to 100,000 decimals. */
const SPARE_PLACES = 10;

export interface PiOptions {
  /** Leave out one term of the first arctangent (from 2), to see what a mistake does. */
  readonly skipTerm?: number | undefined;
  /** Share of the work done, from 0 to 1. */
  readonly onProgress?: (share: number) => void;
}

/** π with this many decimals, cut (not rounded), by an arctangent formula. */
export function computePi(
  formula: PiFormula,
  decimals: number,
  { skipTerm, onProgress }: PiOptions = {},
): string {
  invariant(Number.isInteger(decimals) && decimals > 0, `decimals must be ≥ 1: ${decimals}`);
  const places = decimals + SPARE_PLACES;
  const one = unit(places);
  const parts: ArctanFormula = PI_FORMULAS[formula];
  // Each arctangent needs places / log10(q²) terms, known before it starts.
  const termsOf = (q: bigint) => places / (2 * Math.log10(Number(q)));
  const total = parts.reduce((sum, { inverse }) => sum + termsOf(inverse), 0);
  let done = 0;
  const onTerm = () => onProgress?.(Math.min(++done / total, 1));
  const sum = parts.reduce(
    (acc, { times, inverse }, i) =>
      acc +
      times *
        arctanInverse(inverse, one, {
          skip: i === 0 ? skipTerm : undefined,
          onTerm,
        }),
    0n,
  );
  return toDecimal(sum / unit(SPARE_PLACES), decimals);
}

/** Machin's formula stopped after the same number of terms in both arctangents. */
export function machinAfter(terms: number, places: number): string {
  const one = unit(places);
  const sum = PI_FORMULAS.machin.reduce(
    (acc, { times, inverse }) => acc + times * arctanInverse(inverse, one, { terms }),
    0n,
  );
  return toDecimal(sum, places);
}

/** The simplest series, π = 4 − 4/3 + 4/5 − …, stopped after some terms. */
export function oddSeriesAfter(terms: number, places: number): string {
  const four = 4n * unit(places);
  let sum = 0n;
  for (let k = 0; k < terms; k++) sum += (k % 2 === 0 ? four : -four) / BigInt(2 * k + 1);
  return toDecimal(sum, places);
}

/** Where a run of digits first stands after the decimal point, from 1; undefined if absent. */
export function findInDecimals(pi: string, run: string): number | undefined {
  const start = pi.indexOf('.') + 1;
  const at = run === '' ? -1 : pi.indexOf(run, start);
  return at < 0 ? undefined : at - start + 1;
}
