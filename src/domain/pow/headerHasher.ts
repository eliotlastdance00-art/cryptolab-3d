/* eslint-disable @typescript-eslint/no-non-null-assertion --
 * Mining hot path: every index below is in range by construction (fixed 64-word
 * buffers, 80-byte header), and `?? 0` on each read would cost on every hash. */
import { H0, K } from '../hashing/sha256';
import { invariant } from '../shared/DomainError';

/**
 * SHA-256d of an 80-byte block header, tuned for mining: what a real miner does.
 *
 * - Midstate: the first 64 header bytes never change while the nonce varies, so
 *   their compression is done once. Each nonce then costs 2 compressions, not 3.
 * - No allocation per nonce: fixed word buffers are reused.
 *
 * It is the same FIPS 180-4 function as `sha256()` (tests prove they agree);
 * this one just skips the trace and the garbage.
 */
const HEADER_BYTES = 80;

const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

/** One compression of the 16 words in w[0..15] into `state` (in place). w must hold 64 words. */
function compress(state: Uint32Array, w: Uint32Array): void {
  for (let t = 16; t < 64; t++) {
    const w15 = w[t - 15]!;
    const w2 = w[t - 2]!;
    const s0 = rotr(w15, 7) ^ rotr(w15, 18) ^ (w15 >>> 3);
    const s1 = rotr(w2, 17) ^ rotr(w2, 19) ^ (w2 >>> 10);
    w[t] = (w[t - 16]! + s0 + w[t - 7]! + s1) | 0;
  }
  let a = state[0]!;
  let b = state[1]!;
  let c = state[2]!;
  let d = state[3]!;
  let e = state[4]!;
  let f = state[5]!;
  let g = state[6]!;
  let h = state[7]!;
  for (let t = 0; t < 64; t++) {
    const t1 =
      (h + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[t]! + w[t]!) | 0;
    const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
    h = g;
    g = f;
    f = e;
    e = (d + t1) | 0;
    d = c;
    c = b;
    b = a;
    a = (t1 + t2) | 0;
  }
  state[0] = (state[0]! + a) | 0;
  state[1] = (state[1]! + b) | 0;
  state[2] = (state[2]! + c) | 0;
  state[3] = (state[3]! + d) | 0;
  state[4] = (state[4]! + e) | 0;
  state[5] = (state[5]! + f) | 0;
  state[6] = (state[6]! + g) | 0;
  state[7] = (state[7]! + h) | 0;
}

const readBE = (bytes: Uint8Array, i: number) =>
  ((bytes[i]! << 24) | (bytes[i + 1]! << 16) | (bytes[i + 2]! << 8) | bytes[i + 3]!) >>> 0;

/** Byte-swaps a 32-bit word: the nonce is little-endian on the wire, SHA-256 reads big-endian. */
const bswap = (x: number) =>
  ((x & 0xff) << 24) | ((x & 0xff00) << 8) | ((x >>> 8) & 0xff00) | (x >>> 24);

export interface HeaderHasher {
  /** Writes SHA-256d(header with this nonce) into `out` (32 bytes, internal byte order). */
  hash(nonce: number, out: Uint8Array): void;
}

/** Prepares the midstate of an 80-byte header; the header's own nonce bytes are ignored. */
export function createHeaderHasher(header: Uint8Array): HeaderHasher {
  invariant(header.length === HEADER_BYTES, 'block header must be 80 bytes');
  const w = new Uint32Array(64);
  const mid = new Uint32Array(H0);
  for (let i = 0; i < 16; i++) w[i] = readBE(header, i * 4);
  compress(mid, w);

  // Second block: header bytes 64..79 (3 words + nonce), then padding for an 80-byte message.
  const tail = [readBE(header, 64), readBE(header, 68), readBE(header, 72)] as const;
  const state = new Uint32Array(8);
  const inner = new Uint32Array(8);

  return {
    hash(nonce, out) {
      w.fill(0);
      w[0] = tail[0];
      w[1] = tail[1];
      w[2] = tail[2];
      w[3] = bswap(nonce >>> 0);
      w[4] = 0x80000000;
      w[15] = HEADER_BYTES * 8;
      state.set(mid);
      compress(state, w);
      inner.set(state);

      // Outer hash of the 32-byte inner digest: one block.
      w.fill(0);
      for (let i = 0; i < 8; i++) w[i] = inner[i]!;
      w[8] = 0x80000000;
      w[15] = 32 * 8;
      state.set(H0);
      compress(state, w);
      for (let i = 0; i < 8; i++) {
        const v = state[i]!;
        out[i * 4] = v >>> 24;
        out[i * 4 + 1] = (v >>> 16) & 0xff;
        out[i * 4 + 2] = (v >>> 8) & 0xff;
        out[i * 4 + 3] = v & 0xff;
      }
    },
  };
}

/**
 * Compares a digest (internal order, as SHA-256 outputs it) with a target. Bitcoin
 * reads the digest as a little-endian 256-bit number, so the comparison starts
 * from the last byte. Returns true when digest ≤ target.
 */
export function digestMeetsTarget(digest: Uint8Array, targetBE: Uint8Array): boolean {
  for (let i = 0; i < 32; i++) {
    const d = digest[31 - i]!;
    const t = targetBE[i]!;
    if (d !== t) return d < t;
  }
  return true;
}

/** The 32-byte big-endian form of a target, for digestMeetsTarget. */
export function targetBytes(target: bigint): Uint8Array {
  const out = new Uint8Array(32);
  let x = target;
  for (let i = 31; i >= 0; i--) {
    out[i] = Number(x & 0xffn);
    x >>= 8n;
  }
  return out;
}

/** Leading zero bits of a digest as explorers show it (reversed): how "low" the hash is. */
export function displayZeroBits(digest: Uint8Array): number {
  let bits = 0;
  for (let i = 31; i >= 0; i--) {
    const byte = digest[i]!;
    if (byte === 0) {
      bits += 8;
      continue;
    }
    return bits + Math.clz32(byte) - 24;
  }
  return bits;
}

export interface RangeResult {
  /** Nonces hashed. */
  readonly tried: number;
  readonly found?: { readonly nonce: number; readonly digest: Uint8Array };
  /** The lowest hash seen (most leading zero bits). */
  readonly best: { readonly nonce: number; readonly zeroBits: number; readonly digest: Uint8Array };
  /** Up to `sampleEvery`-spaced digests, for drawing hashes flying at the target. */
  readonly samples: readonly { readonly nonce: number; readonly zeroBits: number }[];
}

/**
 * Hashes nonces start…start+count−1 (wrapping is not allowed: the caller picks
 * the range) and stops at the first digest ≤ target.
 */
export function mineRange(
  hasher: HeaderHasher,
  targetBE: Uint8Array,
  start: number,
  count: number,
  sampleEvery = 0,
): RangeResult {
  invariant(
    Number.isInteger(start) && Number.isInteger(count) && start >= 0 && count >= 0,
    'nonce range must be non-negative integers',
  );
  invariant(start + count <= 2 ** 32, 'nonce range must stay within 32 bits');
  const digest = new Uint8Array(32);
  let best = { nonce: start, zeroBits: -1, digest: new Uint8Array(32) };
  const samples: { nonce: number; zeroBits: number }[] = [];
  for (let i = 0; i < count; i++) {
    const nonce = start + i;
    hasher.hash(nonce, digest);
    const zeroBits = displayZeroBits(digest);
    if (zeroBits > best.zeroBits) best = { nonce, zeroBits, digest: digest.slice() };
    if (sampleEvery > 0 && i % sampleEvery === 0) samples.push({ nonce, zeroBits });
    if (digestMeetsTarget(digest, targetBE)) {
      return { tried: i + 1, found: { nonce, digest: digest.slice() }, best, samples };
    }
  }
  return { tried: count, best, samples };
}
