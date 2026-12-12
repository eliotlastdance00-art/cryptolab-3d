import { extendedGcd, mod, modInverse, modPowTrace, units } from '@domain/modular';
import { fail, ok, type Result } from '../../shared/Result';

/** The clock is drawn with one marker per residue; more than this is unreadable. */
export const CLOCK_MIN = 2;
export const CLOCK_MAX = 36;
const VALUE_LIMIT = 9999;
const EXPONENT_LIMIT = 1_000_000;

function checkInt(value: number, name: string, min: number, max: number): string | undefined {
  if (!Number.isInteger(value)) return `${name} bitin san bolmaly.`;
  if (value < min || value > max) return `${name} ${min} bilen ${max} aralygynda bolmaly.`;
  return undefined;
}

function checkModulus(n: number): string | undefined {
  return checkInt(n, 'Modul (n)', CLOCK_MIN, CLOCK_MAX);
}

// ── a mod n ─────────────────────────────────────────────────────────────────

export interface ReductionView {
  readonly a: number;
  readonly n: number;
  /** a = quotient · n + remainder: the number of full laps around the clock. */
  readonly quotient: number;
  readonly remainder: number;
  readonly equation: string;
}

export function exploreReduction(a: number, n: number): Result<ReductionView> {
  const error = checkModulus(n) ?? checkInt(a, 'San (a)', -VALUE_LIMIT, VALUE_LIMIT);
  if (error) return fail(error);
  const remainder = Number(mod(BigInt(a), BigInt(n)));
  const quotient = (a - remainder) / n;
  const q = quotient < 0 ? `(${quotient})` : `${quotient}`;
  return ok({ a, n, quotient, remainder, equation: `${a} = ${q} · ${n} + ${remainder}` });
}

// ── base^exp mod n ──────────────────────────────────────────────────────────

export type PowerMoveKind = 'start' | 'square' | 'multiply';

export interface PowerMove {
  readonly kind: PowerMoveKind;
  /** Residue after this move. */
  readonly value: number;
  readonly label: string;
}

export interface PowerView {
  readonly base: number;
  readonly exponent: number;
  readonly n: number;
  readonly binary: string;
  readonly moves: readonly PowerMove[];
  readonly result: number;
  /** Multiplications done by square-and-multiply vs. the naive exp − 1. */
  readonly fastMultiplications: number;
  readonly naiveMultiplications: number;
}

export function explorePower(base: number, exponent: number, n: number): Result<PowerView> {
  const error =
    checkModulus(n) ??
    checkInt(base, 'Esas (b)', -VALUE_LIMIT, VALUE_LIMIT) ??
    checkInt(exponent, 'Dereje (e)', 0, EXPONENT_LIMIT);
  if (error) return fail(error);

  const b = Number(mod(BigInt(base), BigInt(n)));
  const { result, steps } = modPowTrace(BigInt(base), BigInt(exponent), BigInt(n));
  const moves: PowerMove[] = [{ kind: 'start', value: 1, label: 'Başlangyç: 1' }];
  let prev = 1;
  for (const step of steps) {
    const sq = Number(step.afterSquare);
    moves.push({ kind: 'square', value: sq, label: `bit ${step.bit}: ${prev}² mod ${n} = ${sq}` });
    prev = sq;
    if (step.bit) {
      const m = Number(step.afterMultiply);
      moves.push({ kind: 'multiply', value: m, label: `${prev} · ${b} mod ${n} = ${m}` });
      prev = m;
    }
  }
  const binary = exponent === 0 ? '0' : exponent.toString(2);
  return ok({
    base,
    exponent,
    n,
    binary,
    moves,
    result: Number(result),
    fastMultiplications: moves.length - 1,
    naiveMultiplications: Math.max(exponent - 1, 0),
  });
}

// ── a⁻¹ mod n ───────────────────────────────────────────────────────────────

export interface InversePair {
  readonly a: number;
  readonly inverse: number;
}

export interface InverseView {
  readonly n: number;
  /** Each pair once (a ≤ inverse); self-inverse elements have a === inverse. */
  readonly pairs: readonly InversePair[];
  /** Residues sharing a factor with n: they have no inverse. */
  readonly nonInvertible: readonly number[];
  /** Euler's φ(n) = number of invertible residues. */
  readonly totient: number;
  readonly isField: boolean;
}

export function exploreInverses(n: number): Result<InverseView> {
  const error = checkModulus(n);
  if (error) return fail(error);
  const N = BigInt(n);
  const unitSet = new Set(units(N).map(Number));
  const pairs: InversePair[] = [];
  const nonInvertible: number[] = [];
  for (let a = 0; a < n; a++) {
    if (!unitSet.has(a)) {
      nonInvertible.push(a);
      continue;
    }
    const inverse = Number(modInverse(BigInt(a), N));
    if (a <= inverse) pairs.push({ a, inverse });
  }
  return ok({ n, pairs, nonInvertible, totient: unitSet.size, isField: unitSet.size === n - 1 });
}

// ── Euclid trace for one inverse ────────────────────────────────────────────

export interface EuclidView {
  readonly lines: readonly string[];
  readonly inverse: number | undefined;
}

export function explainInverse(a: number, n: number): Result<EuclidView> {
  const error = checkModulus(n) ?? checkInt(a, 'San (a)', 0, n - 1);
  if (error) return fail(error);
  const { gcd, steps } = extendedGcd(BigInt(n), BigInt(a));
  const lines = steps.map((s) => `${s.a} = ${s.quotient} · ${s.b} + ${s.remainder}`);
  lines.push(`EUBB(${n}, ${a}) = ${gcd}`);
  const inv = a === 0 ? undefined : modInverse(BigInt(a), BigInt(n));
  return ok({ lines, inverse: inv === undefined ? undefined : Number(inv) });
}
