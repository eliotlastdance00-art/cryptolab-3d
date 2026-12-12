import { concatBytes } from '../hashing/bits';
import { sha256 } from '../hashing/sha256';
import { invariant } from '../shared/DomainError';

/**
 * Proof-of-Work, simplified: a hash is valid when it starts with at least `bits` zero bits,
 * i.e. hash < 2^(256 − bits). Bitcoin compares against a full 256-bit target, but the
 * probability argument is the same: each attempt succeeds with p = 2^−bits.
 */

export const MAX_DIFFICULTY_BITS = 32;

export function leadingZeroBits(hash: Uint8Array): number {
  let bits = 0;
  for (const byte of hash) {
    if (byte === 0) {
      bits += 8;
      continue;
    }
    return bits + Math.clz32(byte) - 24;
  }
  return bits;
}

export const meetsDifficulty = (hash: Uint8Array, bits: number) => leadingZeroBits(hash) >= bits;

/** The nonce as 8 big-endian bytes appended to the block header. */
export function nonceBytes(nonce: number): Uint8Array {
  invariant(Number.isSafeInteger(nonce) && nonce >= 0, 'nonce must be a non-negative safe integer');
  const out = new Uint8Array(8);
  const view = new DataView(out.buffer);
  view.setUint32(0, Math.floor(nonce / 2 ** 32));
  view.setUint32(4, nonce >>> 0);
  return out;
}

export const hashWithNonce = (header: Uint8Array, nonce: number) =>
  sha256(concatBytes(header, nonceBytes(nonce)));

export interface MiningResult {
  /** Nonces tried in this call. */
  readonly attempts: number;
  /** Next nonce to try when resuming. */
  readonly nextNonce: number;
  readonly found?: { readonly nonce: number; readonly hash: Uint8Array };
  /** Best hash seen in this call (most leading zero bits), for the progress display. */
  readonly best: { readonly nonce: number; readonly hash: Uint8Array; readonly zeroBits: number };
  /** Hash of every attempt, only when requested (to draw darts). */
  readonly samples?: readonly Uint8Array[];
}

/** Tries up to `budget` nonces from `startNonce`; resumable so the UI can mine in chunks. */
export function mine(
  header: Uint8Array,
  bits: number,
  startNonce: number,
  budget: number,
  keepSamples = 0,
): MiningResult {
  invariant(
    Number.isInteger(bits) && bits >= 0 && bits <= MAX_DIFFICULTY_BITS,
    'difficulty out of range',
  );
  invariant(Number.isInteger(budget) && budget > 0, 'budget must be positive');
  let best = { nonce: startNonce, hash: hashWithNonce(header, startNonce), zeroBits: -1 };
  const samples: Uint8Array[] = [];
  for (let i = 0; i < budget; i++) {
    const nonce = startNonce + i;
    const hash = i === 0 ? best.hash : hashWithNonce(header, nonce);
    const zeroBits = leadingZeroBits(hash);
    if (samples.length < keepSamples) samples.push(hash);
    if (zeroBits > best.zeroBits) best = { nonce, hash, zeroBits };
    if (zeroBits >= bits) {
      return {
        attempts: i + 1,
        nextNonce: nonce + 1,
        found: { nonce, hash },
        best,
        ...(keepSamples ? { samples } : {}),
      };
    }
  }
  return {
    attempts: budget,
    nextNonce: startNonce + budget,
    best,
    ...(keepSamples ? { samples } : {}),
  };
}

// ── Probability ─────────────────────────────────────────────────────────────

/** Mean of the geometric distribution with success probability 2^−bits. */
export const expectedAttempts = (bits: number) => 2 ** bits;

/** P(first success on attempt k) for the geometric distribution. */
export function geometricPmf(bits: number, k: number): number {
  const p = 2 ** -bits;
  return k < 1 ? 0 : (1 - p) ** (k - 1) * p;
}

/** P(success within n attempts) = 1 − (1 − p)^n. */
export function successWithin(bits: number, n: number): number {
  return n <= 0 ? 0 : 1 - (1 - 2 ** -bits) ** n;
}

/** Hash interpreted as a fraction in [0, 1) using its first 6 bytes (enough for drawing). */
export function hashFraction(hash: Uint8Array): number {
  let x = 0;
  for (let i = 0; i < 6; i++) x = x * 256 + (hash[i] ?? 0);
  return x / 2 ** 48;
}
