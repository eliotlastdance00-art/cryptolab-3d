import {
  hammingDistance,
  ROUNDS,
  sha256StepsOf,
  sha256Trace,
  stateToBytes,
  toBits,
  toHex,
  type Sha256Trace,
} from '@domain/hashing';
import type { Step } from '@domain/shared/trace';
import type { HashVerifier } from '../../ports/HashVerifier';
import { fail, ok, type Result } from '../../shared/Result';

export const MAX_MESSAGE_LENGTH = 200;
export const HASH_BITS = 256;
export { ROUNDS };

const encoder = new TextEncoder();
const utf8 = (text: string) => encoder.encode(text);

export interface RoundSnapshot {
  readonly round: number;
  /** 256 bits of the working state a…h after this round (last block). */
  readonly bitsA: readonly (0 | 1)[];
  readonly bitsB: readonly (0 | 1)[];
  /** Hamming distance between the two working states. */
  readonly distance: number;
}

export interface AvalancheView {
  readonly digestA: string;
  readonly digestB: string;
  readonly digestBitsA: readonly (0 | 1)[];
  readonly digestBitsB: readonly (0 | 1)[];
  readonly distance: number;
  readonly percent: number;
  readonly blocksA: number;
  readonly blocksB: number;
  /** Round-by-round states of the last block; 0 = chaining value, 64 = after the last round. */
  readonly rounds: readonly RoundSnapshot[];
  /** Whether round-by-round comparison is meaningful (same number of blocks). */
  readonly comparableRounds: boolean;
  /**
   * Step-through trace of A's last block, aligned with `rounds`:
   * index 0 = chaining value, 1…64 = rounds, 65 = feed-forward (the digest words).
   */
  readonly walkthroughA: readonly Step[];
  /** A's last padded block as sixteen 32-bit words (hex). */
  readonly blockWordsA: readonly string[];
  /** Byte offset of that block inside the padded message (step highlights are absolute). */
  readonly blockOffsetA: number;
}

const WORD_BYTES = 4;
const BLOCK_BYTES = 64;

function lastBlock(trace: Sha256Trace) {
  const block = trace.blocks.at(-1);
  if (!block) throw new Error('SHA-256 always produces at least one block');
  return block;
}

function validate(text: string, name: string): string | undefined {
  if (text.length > MAX_MESSAGE_LENGTH)
    return `${name} iň köp ${MAX_MESSAGE_LENGTH} harp bolup biler.`;
  return undefined;
}

/** Use case: hash two messages and show how a small change spreads through the rounds. */
export function exploreAvalanche(a: string, b: string): Result<AvalancheView> {
  const error = validate(a, 'Habar A') ?? validate(b, 'Habar B');
  if (error) return fail(error);

  const ta = sha256Trace(utf8(a));
  const tb = sha256Trace(utf8(b));
  const la = lastBlock(ta);
  const lb = lastBlock(tb);
  const comparableRounds = ta.blocks.length === tb.blocks.length;

  const rounds: RoundSnapshot[] = la.states.map((state, round) => {
    const bytesA = stateToBytes(state);
    const bytesB = stateToBytes(lb.states[round] ?? state);
    return {
      round,
      bitsA: toBits(bytesA),
      bitsB: toBits(bytesB),
      distance: hammingDistance(bytesA, bytesB),
    };
  });

  const lastIndex = ta.blocks.length - 1;
  const blockOffsetA = lastIndex * BLOCK_BYTES;
  const block = ta.padded.subarray(blockOffsetA, blockOffsetA + BLOCK_BYTES);
  const blockWordsA = Array.from({ length: BLOCK_BYTES / WORD_BYTES }, (_, i) =>
    toHex(block.subarray(i * WORD_BYTES, (i + 1) * WORD_BYTES)),
  );

  const distance = hammingDistance(ta.digest, tb.digest);
  return ok({
    digestA: toHex(ta.digest),
    digestB: toHex(tb.digest),
    digestBitsA: toBits(ta.digest),
    digestBitsB: toBits(tb.digest),
    distance,
    percent: Math.round((distance / HASH_BITS) * 1000) / 10,
    blocksA: ta.blocks.length,
    blocksB: tb.blocks.length,
    rounds,
    comparableRounds,
    walkthroughA: sha256StepsOf(ta).filter((st) => st.state.block === lastIndex),
    blockWordsA,
    blockOffsetA,
  });
}

/** Suggests a one-character edit: changes the last character to its neighbour in the alphabet. */
export function tweakOneCharacter(text: string): string {
  if (text.length === 0) return 'a';
  const chars = [...text];
  const last = chars.length - 1;
  const code = chars[last]?.codePointAt(0) ?? 0x60;
  chars[last] = String.fromCodePoint(code === 0x7a ? 0x61 : code + 1);
  return chars.join('');
}

export type VerificationStatus = 'match' | 'mismatch' | 'unavailable';

/** Use case: cross-check our from-scratch SHA-256 against an independent implementation. */
export async function verifyAgainstPlatform(
  verifier: HashVerifier,
  text: string,
  ourDigestHex: string,
): Promise<VerificationStatus> {
  try {
    const theirs = toHex(await verifier.sha256(utf8(text)));
    return theirs === ourDigestHex ? 'match' : 'mismatch';
  } catch {
    return 'unavailable';
  }
}
