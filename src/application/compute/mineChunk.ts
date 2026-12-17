import { bytesFromHex } from '@domain/bytes';
import { toHex } from '@domain/hashing';
import { createHeaderHasher, mineRange, targetBytes, targetFromCompact } from '@domain/pow';
import type { MiningJob } from '../ports/MiningEngine';

const SAMPLES_PER_CHUNK = 24;

export interface ChunkRequest {
  readonly job: MiningJob;
  readonly start: number;
  readonly count: number;
}

/** What is learned from one chunk of nonces. */
export interface ChunkResult {
  readonly start: number;
  readonly tried: number;
  readonly found?: { readonly nonce: number; readonly hash: string };
  readonly bestZeroBits: number;
  readonly samples: readonly number[];
}

/** Use case: hash one chunk of nonces, stopping at the first one that meets the target. */
export function mineChunk(job: MiningJob, start: number, count: number): ChunkResult {
  const hasher = createHeaderHasher(bytesFromHex(job.headerHex));
  const target = targetBytes(targetFromCompact(job.bits));
  const r = mineRange(
    hasher,
    target,
    start,
    count,
    Math.max(1, Math.floor(count / SAMPLES_PER_CHUNK)),
  );
  return {
    start,
    tried: r.tried,
    ...(r.found && {
      found: { nonce: r.found.nonce, hash: toHex(r.found.digest.slice().reverse()) },
    }),
    bestZeroBits: r.best.zeroBits,
    samples: r.samples.map((s) => s.zeroBits),
  };
}
