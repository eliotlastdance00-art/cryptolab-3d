import { bytesFromHex } from '@domain/bytes';
import { toHex } from '@domain/hashing';
import { createHeaderHasher, mineRange, targetBytes, targetFromCompact } from '@domain/pow';
import type { MiningJob, MiningOutcome, MiningProgress, MiningRun } from '@application/index';

/** What one executor reports for one chunk of nonces. */
export interface ChunkResult {
  readonly start: number;
  readonly tried: number;
  readonly found?: { readonly nonce: number; readonly hash: string };
  readonly bestZeroBits: number;
  readonly samples: readonly number[];
}

/** Hashes one chunk somewhere (a Web Worker, or this thread). */
export type ChunkExecutor = (job: MiningJob, start: number, count: number) => Promise<ChunkResult>;

/** ~0.1 s of work per chunk on a laptop core: fine-grained enough to cancel and report. */
export const CHUNK = 100_000;
const SAMPLES_PER_CHUNK = 24;
const PROGRESS_MS = 120;

/** The pure hashing a chunk does, shared by the worker and the inline fallback. */
export function runChunk(job: MiningJob, start: number, count: number): ChunkResult {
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

/**
 * Hands out chunks in ascending nonce order to several executors at once. When
 * one chunk finds a nonce, chunks above it are no longer issued, and the run
 * waits only for in-flight chunks below it, so the result is always the
 * lowest valid nonce, exactly as a single sequential search would report.
 */
export function runScheduled(
  job: MiningJob,
  executors: readonly ChunkExecutor[],
  onProgress: (p: MiningProgress) => void,
  now: () => number = () => performance.now(),
): MiningRun {
  let cancelled = false;
  let next = job.start;
  let tried = 0;
  let bestZeroBits = 0;
  let recent: number[] = [];
  let found: ChunkResult['found'];
  const began = now();
  let lastReport = -Infinity;

  const report = (force = false) => {
    const t = now();
    if (!force && t - lastReport < PROGRESS_MS) return;
    lastReport = t;
    const seconds = Math.max((t - began) / 1000, 1e-3);
    onProgress({ tried, hashrate: tried / seconds, bestZeroBits, samples: recent });
    recent = [];
  };

  const take = (): { start: number; count: number } | undefined => {
    const limit = found ? found.nonce : job.end;
    if (cancelled || next >= limit) return undefined;
    const start = next;
    const count = Math.min(CHUNK, limit - start);
    next += count;
    return { start, count };
  };

  async function lane(exec: ChunkExecutor) {
    for (let chunk = take(); chunk; chunk = take()) {
      const r = await exec(job, chunk.start, chunk.count);
      if (cancelled) return;
      tried += r.tried;
      bestZeroBits = Math.max(bestZeroBits, r.bestZeroBits);
      recent.push(...r.samples);
      if (r.found && (!found || r.found.nonce < found.nonce)) found = r.found;
      report();
    }
  }

  const done = Promise.all(executors.map(lane)).then((): MiningOutcome => {
    report(true);
    return { ...(found && !cancelled && { found }), tried, elapsedMs: now() - began };
  });

  return {
    done,
    cancel() {
      cancelled = true;
    },
  };
}
