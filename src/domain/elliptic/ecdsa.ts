import { mod, modInverse } from '../modular/modular';
import { invariant } from '../shared/DomainError';
import { add, isInfinity, scalarMultiply, type Curve, type Point } from './curve';

/** Curve plus a generator G of prime order n. */
export interface Domain {
  readonly curve: Curve;
  readonly G: Point;
  readonly n: bigint;
}

export interface Signature {
  readonly r: bigint;
  readonly s: bigint;
}

export const publicKey = (d: Domain, privateKey: bigint): Point =>
  scalarMultiply(d.curve, privateKey, d.G);

/**
 * ECDSA signing with an explicit nonce k, so every step can be shown.
 * Real implementations derive k deterministically (RFC 6979): reusing k leaks the key.
 */
export function sign(d: Domain, privateKey: bigint, z: bigint, k: bigint): Signature | undefined {
  invariant(privateKey > 0n && privateKey < d.n, 'private key must be in [1, n-1]');
  invariant(k > 0n && k < d.n, 'nonce must be in [1, n-1]');
  const R = scalarMultiply(d.curve, k, d.G);
  if (isInfinity(R)) return undefined;
  const r = mod(R.x, d.n);
  const kInv = modInverse(k, d.n);
  if (r === 0n || kInv === undefined) return undefined;
  const s = mod(kInv * (mod(z, d.n) + r * privateKey), d.n);
  return s === 0n ? undefined : { r, s };
}

export interface EcdsaVerification {
  readonly valid: boolean;
  readonly w?: bigint;
  readonly u1?: bigint;
  readonly u2?: bigint;
  readonly point?: Point;
}

export function verify(d: Domain, Q: Point, z: bigint, { r, s }: Signature): EcdsaVerification {
  if (isInfinity(Q) || r <= 0n || r >= d.n || s <= 0n || s >= d.n) return { valid: false };
  const w = modInverse(s, d.n);
  if (w === undefined) return { valid: false };
  const u1 = mod(mod(z, d.n) * w, d.n);
  const u2 = mod(r * w, d.n);
  const point = add(d.curve, scalarMultiply(d.curve, u1, d.G), scalarMultiply(d.curve, u2, Q));
  const valid = !isInfinity(point) && mod(point.x, d.n) === r;
  return { valid, w, u1, u2, point };
}
