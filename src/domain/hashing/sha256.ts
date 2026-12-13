/**
 * SHA-256 (FIPS 180-4) written from scratch so every round can be inspected.
 * All arithmetic is on 32-bit unsigned words: `>>> 0` reduces modulo 2³².
 */

/** First 32 bits of the fractional parts of the cube roots of the first 64 primes. */
export const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

/** First 32 bits of the fractional parts of the square roots of the first 8 primes. */
export const H0 = [
  0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
];

export const ROUNDS = 64;

/** K[t], the round constant added in round t (0…63). */
export const roundConstant = (t: number): number => K[t] ?? 0;

/** Eight 32-bit working variables a…h. */
export type State = readonly [number, number, number, number, number, number, number, number];

/** Typed-array read; indices are in range by construction, `?? 0` satisfies the checker. */
const at = (xs: ArrayLike<number>, i: number): number => xs[i] ?? 0;

const rotr = (x: number, n: number) => ((x >>> n) | (x << (32 - n))) >>> 0;
const ch = (x: number, y: number, z: number) => ((x & y) ^ (~x & z)) >>> 0;
const maj = (x: number, y: number, z: number) => ((x & y) ^ (x & z) ^ (y & z)) >>> 0;
const bigSigma0 = (x: number) => (rotr(x, 2) ^ rotr(x, 13) ^ rotr(x, 22)) >>> 0;
const bigSigma1 = (x: number) => (rotr(x, 6) ^ rotr(x, 11) ^ rotr(x, 25)) >>> 0;
const smallSigma0 = (x: number) => (rotr(x, 7) ^ rotr(x, 18) ^ (x >>> 3)) >>> 0;
const smallSigma1 = (x: number) => (rotr(x, 17) ^ rotr(x, 19) ^ (x >>> 10)) >>> 0;

/** Pads to a multiple of 64 bytes: 0x80, zeros, then the bit length as a 64-bit big-endian integer. */
export function pad(message: Uint8Array): Uint8Array {
  const bitLength = message.length * 8;
  const total = Math.ceil((message.length + 9) / 64) * 64;
  const out = new Uint8Array(total);
  out.set(message);
  out[message.length] = 0x80;
  const view = new DataView(out.buffer);
  view.setUint32(total - 8, Math.floor(bitLength / 2 ** 32));
  view.setUint32(total - 4, bitLength >>> 0);
  return out;
}

/** Expands one 64-byte block into the 64-word message schedule W. */
export function messageSchedule(block: Uint8Array): Uint32Array {
  const view = new DataView(block.buffer, block.byteOffset, 64);
  const w = new Uint32Array(64);
  for (let t = 0; t < 16; t++) w[t] = view.getUint32(t * 4);
  for (let t = 16; t < 64; t++)
    w[t] =
      (smallSigma1(at(w, t - 2)) + at(w, t - 7) + smallSigma0(at(w, t - 15)) + at(w, t - 16)) >>> 0;
  return w;
}

export interface BlockTrace {
  readonly schedule: Uint32Array;
  /** states[0] is the input chaining value; states[r] is a…h after round r (r = 1…64). */
  readonly states: readonly State[];
  /** Chaining value after the feed-forward addition. */
  readonly output: State;
}

export interface Sha256Trace {
  readonly digest: Uint8Array;
  /** The padded message the blocks were cut from. */
  readonly padded: Uint8Array;
  readonly blocks: readonly BlockTrace[];
}

/** One compression; records every round only when `record` is set (mining needs speed). */
function compress(h: State, block: Uint8Array, record: boolean): BlockTrace {
  const w = messageSchedule(block);
  let [a, b, c, d, e, f, g, hh] = h;
  const states: State[] = [h];
  for (let t = 0; t < ROUNDS; t++) {
    const t1 = (hh + bigSigma1(e) + ch(e, f, g) + at(K, t) + at(w, t)) >>> 0;
    const t2 = (bigSigma0(a) + maj(a, b, c)) >>> 0;
    [hh, g, f, e, d, c, b, a] = [g, f, e, (d + t1) >>> 0, c, b, a, (t1 + t2) >>> 0];
    if (record || t === ROUNDS - 1) states.push([a, b, c, d, e, f, g, hh]);
  }
  const final = states[states.length - 1] ?? h;
  const output = h.map((x, i) => (x + at(final, i)) >>> 0) as unknown as State;
  return { schedule: w, states, output };
}

export function stateToBytes(state: State): Uint8Array {
  const out = new Uint8Array(32);
  const view = new DataView(out.buffer);
  state.forEach((word, i) => view.setUint32(i * 4, word));
  return out;
}

function run(message: Uint8Array, record: boolean): Sha256Trace {
  const padded = pad(message);
  let h = H0 as unknown as State;
  const blocks: BlockTrace[] = [];
  for (let offset = 0; offset < padded.length; offset += 64) {
    const trace = compress(h, padded.subarray(offset, offset + 64), record);
    if (record) blocks.push(trace);
    h = trace.output;
  }
  return { digest: stateToBytes(h), padded, blocks };
}

/** Full SHA-256 with the working state recorded after every round of every block. */
export function sha256Trace(message: Uint8Array): Sha256Trace {
  return run(message, true);
}

/** SHA-256 without the trace: what mining calls millions of times. */
export function sha256(message: Uint8Array): Uint8Array {
  return run(message, false).digest;
}
