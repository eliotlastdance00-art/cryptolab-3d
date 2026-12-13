import type { IndexRange, Step, Traced } from '../shared/trace';
import { roundConstant, sha256Trace, ROUNDS, type Sha256Trace } from './sha256';
import { toHex } from './bits';

const BLOCK_BYTES = 64;
const WORD_BYTES = 4;

/**
 * Words of a block that round t reads: W[t] itself for t < 16, otherwise the
 * message words among the four it is expanded from
 * (σ1(W[t-2]) + W[t-7] + σ0(W[t-15]) + W[t-16]). Computed once.
 */
const SOURCES: readonly (readonly number[])[] = Array.from({ length: ROUNDS }, (_, t) =>
  t < 16 ? [t] : [t - 16, t - 15, t - 7, t - 2].filter((i) => i < 16),
);

const wordRanges = (offset: number, words: readonly number[]): IndexRange[] =>
  words.map((i) => ({ start: offset + i * WORD_BYTES, end: offset + (i + 1) * WORD_BYTES }));

/**
 * SHA-256 as a step-by-step trace: for every 64-byte block, the starting
 * chaining value, the 64 rounds (a…h, W[t], K[t] as raw 32-bit numbers) and
 * the feed-forward addition, then the digest (hex). Highlights index into the
 * padded message. Values stay raw numbers: formatting is the UI's job (and
 * formatting 640 hex strings per block would make tracing ~10× slower).
 */
export function sha256Steps(message: Uint8Array): Traced<Uint8Array> & { padded: Uint8Array } {
  const recorded = sha256Trace(message);
  return { result: recorded.digest, trace: sha256StepsOf(recorded), padded: recorded.padded };
}

/** Turns an already recorded SHA-256 trace into steps (no hashing). */
export function sha256StepsOf({ digest, blocks }: Sha256Trace): Step[] {
  const trace: Step[] = [];
  blocks.forEach(({ states, schedule, output }, block) => {
    const offset = block * BLOCK_BYTES;
    states.forEach(([a, b, c, d, e, f, g, h], i) => {
      if (i === 0) {
        trace.push({
          id: `b${block}.init`,
          labelKey: 'sha256.init',
          state: { block, a, b, c, d, e, f, g, h },
          highlight: [{ start: offset, end: offset + BLOCK_BYTES }],
        });
        return;
      }
      const t = i - 1;
      trace.push({
        id: `b${block}.r${t}`,
        labelKey: 'sha256.round',
        state: { block, t, W: schedule[t] ?? 0, K: roundConstant(t), a, b, c, d, e, f, g, h },
        highlight: wordRanges(offset, SOURCES[t] ?? []),
      });
    });
    const [H0, H1, H2, H3, H4, H5, H6, H7] = output;
    trace.push({
      id: `b${block}.add`,
      labelKey: 'sha256.feedForward',
      state: { block, H0, H1, H2, H3, H4, H5, H6, H7 },
      highlight: [],
    });
  });

  trace.push({
    id: 'digest',
    labelKey: 'sha256.digest',
    state: { digest: toHex(digest) },
    highlight: [],
  });
  return trace;
}
