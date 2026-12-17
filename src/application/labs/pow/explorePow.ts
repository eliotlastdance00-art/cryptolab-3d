import { toHex } from '@domain/hashing';
import {
  expectedAttempts,
  hashFraction,
  hashWithNonce,
  leadingZeroBits,
  meetsDifficulty,
  mine,
  successWithin,
} from '@domain/pow';
import { fail, ok, type Result } from '../../shared/Result';

export const MIN_BITS = 1;
export const MAX_MINING_BITS = 24;
export const CHAIN_BITS = 12;
export const MAX_DARTS = 600;
const ZERO_HASH = '0'.repeat(64);

const encoder = new TextEncoder();
const blockHeader = (index: number, prevHash: string, data: string) =>
  encoder.encode(`${index}|${prevHash}|${data}`);

// ── Difficulty ──────────────────────────────────────────────────────────────

export interface DifficultyView {
  readonly bits: number;
  readonly expectedAttempts: number;
  /** Probability of success within the expected number of attempts (≈ 63%). */
  readonly withinExpected: number;
  /** Attempts needed for a 99% chance of success. */
  readonly attemptsFor99: number;
}

export function exploreDifficulty(bits: number): Result<DifficultyView> {
  if (!Number.isInteger(bits) || bits < MIN_BITS || bits > MAX_MINING_BITS)
    return fail(`Kynlyk ${MIN_BITS} bilen ${MAX_MINING_BITS} bit aralygynda bolmaly.`);
  const expected = expectedAttempts(bits);
  return ok({
    bits,
    expectedAttempts: expected,
    withinExpected: successWithin(bits, expected),
    attemptsFor99: Math.ceil(Math.log(0.01) / Math.log(1 - 2 ** -bits)),
  });
}

// ── Mining session ──────────────────────────────────────────────────────────

export interface Dart {
  readonly zeroBits: number;
  /** Position around the ring, 0…1, taken from the hash itself. */
  readonly angle: number;
}

export interface MiningState {
  readonly data: string;
  readonly bits: number;
  readonly header: Uint8Array;
  readonly nextNonce: number;
  readonly attempts: number;
  readonly bestHash: string;
  readonly bestZeroBits: number;
  readonly found?: { readonly nonce: number; readonly hash: string };
  /** Most recent attempts, newest last (capped at MAX_DARTS). */
  readonly darts: readonly Dart[];
}

export function startMining(data: string, bits: number): Result<MiningState> {
  const d = exploreDifficulty(bits);
  if (!d.ok) return fail(d.error);
  if (data.length > 200) return fail('Blogyň maglumaty iň köp 200 harp bolup biler.');
  return ok({
    data,
    bits,
    header: blockHeader(1, ZERO_HASH, data),
    nextNonce: 0,
    attempts: 0,
    bestHash: '',
    bestZeroBits: -1,
    darts: [],
  });
}

const toDart = (hash: Uint8Array): Dart => ({
  zeroBits: leadingZeroBits(hash),
  angle: hashFraction(hash.subarray(8)),
});

/** Use case step: mine `budget` more nonces. Pure: returns the next state. */
export function continueMining(state: MiningState, budget: number): MiningState {
  if (state.found) return state;
  const r = mine(state.header, state.bits, state.nextNonce, budget, MAX_DARTS);
  const darts = [...state.darts, ...(r.samples ?? []).map(toDart)].slice(-MAX_DARTS);
  const better = r.best.zeroBits > state.bestZeroBits;
  return {
    ...state,
    nextNonce: r.nextNonce,
    attempts: state.attempts + r.attempts,
    bestHash: better ? toHex(r.best.hash) : state.bestHash,
    bestZeroBits: better ? r.best.zeroBits : state.bestZeroBits,
    darts,
    ...(r.found ? { found: { nonce: r.found.nonce, hash: toHex(r.found.hash) } } : {}),
  };
}

// ── Chain ───────────────────────────────────────────────────────────────────

export interface ChainBlock {
  readonly index: number;
  readonly data: string;
  /** The previous block's hash as recorded in this block. */
  readonly prevHash: string;
  readonly nonce: number;
}

export interface ValidatedBlock extends ChainBlock {
  readonly hash: string;
  readonly zeroBits: number;
  readonly meetsDifficulty: boolean;
  readonly linked: boolean;
  readonly valid: boolean;
}

export const DEFAULT_CHAIN_DATA: readonly string[] = [
  'Genezis: 50 BTC → Aýna',
  'Aýna → Merdan: 5 BTC',
  'Merdan → Leýli: 2 BTC',
  'Leýli → Serdar: 1 BTC',
];

function hashOf(b: ChainBlock): Uint8Array {
  return hashWithNonce(blockHeader(b.index, b.prevHash, b.data), b.nonce);
}

function mineBlock(index: number, prevHash: string, data: string, bits: number): ChainBlock {
  const header = blockHeader(index, prevHash, data);
  const r = mine(header, bits, 0, 64 * 2 ** bits);
  return { index, data, prevHash, nonce: r.found?.nonce ?? r.nextNonce };
}

/** Use case: mine a fresh chain where every block links to the previous one. */
export function buildChain(data: readonly string[], bits = CHAIN_BITS): ChainBlock[] {
  const chain: ChainBlock[] = [];
  let prev = ZERO_HASH;
  data.forEach((d, i) => {
    const block = mineBlock(i, prev, d, bits);
    chain.push(block);
    prev = toHex(hashOf(block));
  });
  return chain;
}

/** Use case: check each block's proof-of-work and its link to the previous block. */
export function validateChain(chain: readonly ChainBlock[], bits = CHAIN_BITS): ValidatedBlock[] {
  const out: ValidatedBlock[] = [];
  chain.forEach((b, i) => {
    const h = hashOf(b);
    const expectedPrev = i === 0 ? ZERO_HASH : (out[i - 1]?.hash ?? '');
    const pow = meetsDifficulty(h, bits);
    const linked = b.prevHash === expectedPrev;
    const previousValid = i === 0 || out[i - 1]?.valid === true;
    out.push({
      ...b,
      hash: toHex(h),
      zeroBits: leadingZeroBits(h),
      meetsDifficulty: pow,
      linked,
      valid: pow && linked && previousValid,
    });
  });
  return out;
}

export function editBlock(chain: readonly ChainBlock[], index: number, data: string): ChainBlock[] {
  return chain.map((b) => (b.index === index ? { ...b, data } : b));
}

/** Use case: re-link a block to its predecessor and mine a new nonce for it. */
export function remineBlock(
  chain: readonly ChainBlock[],
  index: number,
  bits = CHAIN_BITS,
): ChainBlock[] {
  const before = chain[index - 1];
  const prev = index === 0 || !before ? ZERO_HASH : toHex(hashOf(before));
  return chain.map((b) => (b.index === index ? mineBlock(index, prev, b.data, bits) : b));
}

// ── Experiment ──────────────────────────────────────────────────────────────

export const MAX_EXPERIMENT_BITS = 8;
export const MAX_TRIALS = 400;

export interface HistogramBin {
  readonly from: number;
  readonly to: number;
  readonly observed: number;
  readonly expected: number;
}

export interface ExperimentView {
  readonly bits: number;
  readonly trials: number;
  readonly mean: number;
  readonly theoreticalMean: number;
  readonly bins: readonly HistogramBin[];
}

/** Use case: mine many independent blocks and compare attempt counts with the geometric law. */
export function runExperiment(
  bits: number,
  trials: number,
  seed = 0,
  report: (share: number) => void = () => undefined,
): Result<ExperimentView> {
  if (!Number.isInteger(bits) || bits < MIN_BITS || bits > MAX_EXPERIMENT_BITS)
    return fail(`Synag üçin kynlyk ${MIN_BITS}–${MAX_EXPERIMENT_BITS} bit bolmaly.`);
  if (!Number.isInteger(trials) || trials < 10 || trials > MAX_TRIALS)
    return fail(`Synag sany 10–${MAX_TRIALS} bolmaly.`);

  const attempts: number[] = [];
  for (let i = 0; i < trials; i++) {
    attempts.push(mine(encoder.encode(`synag ${seed}:${i}`), bits, 0, 10_000_000).attempts);
    report((i + 1) / trials);
  }
  const theoreticalMean = expectedAttempts(bits);
  const BINS = 16;
  const limit = Math.max(BINS, Math.ceil(theoreticalMean * 4));
  const width = Math.ceil(limit / BINS);
  const cdf = (k: number) => successWithin(bits, k);
  const bins: HistogramBin[] = Array.from({ length: BINS }, (_, i) => {
    const from = i * width + 1;
    const last = i === BINS - 1;
    const to = last ? Number.POSITIVE_INFINITY : (i + 1) * width;
    const observed = attempts.filter((a) => a >= from && a <= to).length;
    const expected = trials * ((last ? 1 : cdf(to)) - cdf(from - 1));
    return { from, to, observed, expected };
  });
  return ok({
    bits,
    trials,
    mean: attempts.reduce((s, a) => s + a, 0) / trials,
    theoreticalMean,
    bins,
  });
}
