import { invariant } from '../shared/DomainError';

/** Mathematical modulo: always returns a value in [0, n), also for negative a. */
export function mod(a: bigint, n: bigint): bigint {
  invariant(n > 0n, 'modulus must be positive');
  const r = a % n;
  return r < 0n ? r + n : r;
}

export function addMod(a: bigint, b: bigint, n: bigint): bigint {
  return mod(a + b, n);
}

export function mulMod(a: bigint, b: bigint, n: bigint): bigint {
  return mod(a * b, n);
}

/** One bit of left-to-right square-and-multiply. */
export interface PowStep {
  /** Position of the exponent bit, most significant first. */
  readonly bitIndex: number;
  readonly bit: 0 | 1;
  /** Accumulator after squaring. */
  readonly afterSquare: bigint;
  /** Accumulator after the optional multiply (equals afterSquare when bit = 0). */
  readonly afterMultiply: bigint;
}

export interface PowTrace {
  readonly result: bigint;
  readonly steps: readonly PowStep[];
}

/**
 * base^exp mod n by left-to-right square-and-multiply.
 * Takes O(log exp) multiplications, which is why RSA and ECDSA are practical.
 */
export function modPowTrace(base: bigint, exp: bigint, n: bigint): PowTrace {
  invariant(exp >= 0n, 'exponent must be non-negative');
  const b = mod(base, n);
  let acc = mod(1n, n);
  const steps: PowStep[] = [];
  const bits = exp === 0n ? '' : exp.toString(2);
  for (let i = 0; i < bits.length; i++) {
    const bit = bits[i] === '1' ? 1 : 0;
    const afterSquare = mulMod(acc, acc, n);
    acc = bit ? mulMod(afterSquare, b, n) : afterSquare;
    steps.push({ bitIndex: i, bit, afterSquare, afterMultiply: acc });
  }
  return { result: acc, steps };
}

export function modPow(base: bigint, exp: bigint, n: bigint): bigint {
  return modPowTrace(base, exp, n).result;
}

export interface EuclidStep {
  readonly a: bigint;
  readonly b: bigint;
  readonly quotient: bigint;
  readonly remainder: bigint;
}

export interface ExtendedGcd {
  readonly gcd: bigint;
  /** Bézout coefficients: a·x + b·y = gcd. */
  readonly x: bigint;
  readonly y: bigint;
  readonly steps: readonly EuclidStep[];
}

/** Extended Euclidean algorithm for non-negative a, b, with its division steps. */
export function extendedGcd(a: bigint, b: bigint): ExtendedGcd {
  invariant(a >= 0n && b >= 0n, 'gcd inputs must be non-negative');
  let [oldR, r] = [a, b];
  let [oldS, s] = [1n, 0n];
  let [oldT, t] = [0n, 1n];
  const steps: EuclidStep[] = [];
  while (r !== 0n) {
    const q = oldR / r;
    steps.push({ a: oldR, b: r, quotient: q, remainder: oldR - q * r });
    [oldR, r] = [r, oldR - q * r];
    [oldS, s] = [s, oldS - q * s];
    [oldT, t] = [t, oldT - q * t];
  }
  return { gcd: oldR, x: oldS, y: oldT, steps };
}

export function gcd(a: bigint, b: bigint): bigint {
  return extendedGcd(a < 0n ? -a : a, b < 0n ? -b : b).gcd;
}

/** a⁻¹ mod n, or undefined when gcd(a, n) ≠ 1 (no inverse exists). */
export function modInverse(a: bigint, n: bigint): bigint | undefined {
  invariant(n > 1n, 'modulus must be greater than 1');
  const { gcd: g, x } = extendedGcd(mod(a, n), n);
  return g === 1n ? mod(x, n) : undefined;
}

/** The multiplicative group (ℤ/nℤ)*: residues coprime to n. Its size is φ(n). */
export function units(n: bigint): bigint[] {
  invariant(n > 1n, 'modulus must be greater than 1');
  const out: bigint[] = [];
  for (let a = 1n; a < n; a++) if (gcd(a, n) === 1n) out.push(a);
  return out;
}
