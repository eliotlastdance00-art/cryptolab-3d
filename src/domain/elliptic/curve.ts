import { mod, modInverse } from '../modular/modular';
import { defined, invariant } from '../shared/DomainError';

/** Short Weierstrass curve y² = x³ + ax + b over the prime field 𝔽ₚ. */
export interface Curve {
  readonly a: bigint;
  readonly b: bigint;
  readonly p: bigint;
}

/** Affine point, or the point at infinity 𝒪 (the group's identity). */
export type Point = { readonly x: bigint; readonly y: bigint } | typeof INFINITY;
export const INFINITY = Object.freeze({ infinity: true as const });

export const isInfinity = (P: Point): P is typeof INFINITY => P === INFINITY;

export function makeCurve(a: bigint, b: bigint, p: bigint): Curve {
  invariant(p > 3n, 'p must be a prime greater than 3');
  const disc = mod(4n * a ** 3n + 27n * b ** 2n, p);
  invariant(disc !== 0n, 'singular curve: 4a³ + 27b² ≡ 0 (mod p)');
  return { a: mod(a, p), b: mod(b, p), p };
}

export function isOnCurve(c: Curve, P: Point): boolean {
  if (isInfinity(P)) return true;
  return mod(P.y * P.y - (P.x ** 3n + c.a * P.x + c.b), c.p) === 0n;
}

export function pointsEqual(P: Point, Q: Point): boolean {
  if (isInfinity(P) || isInfinity(Q)) return P === Q;
  return P.x === Q.x && P.y === Q.y;
}

export function negate(c: Curve, P: Point): Point {
  return isInfinity(P) ? P : { x: P.x, y: mod(-P.y, c.p) };
}

export interface AdditionTrace {
  readonly result: Point;
  /** Slope of the chord (P ≠ Q) or tangent (P = Q); undefined for a vertical line. */
  readonly lambda?: bigint;
  readonly kind: 'identity' | 'inverse' | 'chord' | 'tangent';
}

/** Group law with the slope used, so the line through P and Q can be drawn. */
export function addTrace(c: Curve, P: Point, Q: Point): AdditionTrace {
  if (isInfinity(P)) return { result: Q, kind: 'identity' };
  if (isInfinity(Q)) return { result: P, kind: 'identity' };
  if (P.x === Q.x && mod(P.y + Q.y, c.p) === 0n) return { result: INFINITY, kind: 'inverse' };

  const tangent = P.x === Q.x;
  const num = tangent ? 3n * P.x * P.x + c.a : Q.y - P.y;
  const den = tangent ? 2n * P.y : Q.x - P.x;
  const lambda = mod(num * defined(modInverse(den, c.p), 'slope denominator inverse'), c.p);
  const x = mod(lambda * lambda - P.x - Q.x, c.p);
  const y = mod(lambda * (P.x - x) - P.y, c.p);
  return { result: { x, y }, lambda, kind: tangent ? 'tangent' : 'chord' };
}

export function add(c: Curve, P: Point, Q: Point): Point {
  return addTrace(c, P, Q).result;
}

export interface ScalarStep {
  readonly bit: 0 | 1;
  readonly afterDouble: Point;
  readonly afterAdd: Point;
}

/** k·P by left-to-right double-and-add: the elliptic-curve twin of square-and-multiply. */
export function scalarMultiplyTrace(
  c: Curve,
  k: bigint,
  P: Point,
): { result: Point; steps: ScalarStep[] } {
  invariant(k >= 0n, 'scalar must be non-negative');
  let acc: Point = INFINITY;
  const steps: ScalarStep[] = [];
  for (const ch of k === 0n ? '' : k.toString(2)) {
    const bit = ch === '1' ? 1 : 0;
    const afterDouble = add(c, acc, acc);
    acc = bit ? add(c, afterDouble, P) : afterDouble;
    steps.push({ bit, afterDouble, afterAdd: acc });
  }
  return { result: acc, steps };
}

export function scalarMultiply(c: Curve, k: bigint, P: Point): Point {
  return scalarMultiplyTrace(c, k, P).result;
}

/** All affine points of a small curve (brute force; for teaching-size p only). */
export function enumeratePoints(c: Curve): { x: bigint; y: bigint }[] {
  invariant(c.p <= 10_007n, 'enumeration is only for small fields');
  const roots = new Map<bigint, bigint[]>();
  for (let y = 0n; y < c.p; y++) {
    const s = mod(y * y, c.p);
    roots.set(s, [...(roots.get(s) ?? []), y]);
  }
  const out: { x: bigint; y: bigint }[] = [];
  for (let x = 0n; x < c.p; x++)
    for (const y of roots.get(mod(x ** 3n + c.a * x + c.b, c.p)) ?? []) out.push({ x, y });
  return out;
}

/** Smallest n > 0 with n·P = 𝒪 (walks the cyclic subgroup; small curves only). */
export function pointOrder(c: Curve, P: Point): bigint {
  let n = 1n;
  for (let Q = P; !isInfinity(Q); Q = add(c, Q, P)) {
    n++;
    invariant(n <= 4n * c.p, 'order search exceeded the Hasse bound');
  }
  return n;
}
