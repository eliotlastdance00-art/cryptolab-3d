import type {
  ChunkResult,
  MiningJob,
  MiningOutcome,
  MiningProgress,
  MiningRun,
} from '@application/index';

/**
 * Hashes one chunk somewhere (a Web Worker, or this thread). Resolves to
 * undefined when the chunk was cancelled; rejects when it could not be hashed.
 */
export type ChunkExecutor = (
  job: MiningJob,
  start: number,
  count: number,
) => Promise<ChunkResult | undefined>;

/** ~0.1 s of work per chunk on a laptop core: fine-grained enough to cancel and report. */
export const CHUNK = 100_000;
const PROGRESS_MS = 120;

/**
 * Hands out chunks in ascending nonce order to several executors at once. When
 * one chunk finds a nonce, chunks above it are no longer issued, and the run
 * waits only for in-flight chunks below it, so the result is always the
 * lowest valid nonce, exactly as a single sequential search would report.
 * A chunk that fails ends the whole run: skipping it could miss the lowest one.
 */
export function runScheduled(
  job: MiningJob,
  executors: readonly ChunkExecutor[],
  onProgress: (p: MiningProgress) => void,
  now: () => number = () => performance.now(),
): MiningRun {
  let cancelled = false;
  let failed = false;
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
    if (cancelled || failed || next >= limit) return undefined;
    const start = next;
    const count = Math.min(CHUNK, limit - start);
    next += count;
    return { start, count };
  };

  async function lane(exec: ChunkExecutor) {
    for (let chunk = take(); chunk; chunk = take()) {
      const r = await exec(job, chunk.start, chunk.count);
      if (cancelled || !r) return;
      tried += r.tried;
      bestZeroBits = Math.max(bestZeroBits, r.bestZeroBits);
      recent.push(...r.samples);
      if (r.found && (!found || r.found.nonce < found.nonce)) found = r.found;
      report();
    }
  }

  const guarded = (exec: ChunkExecutor) =>
    lane(exec).catch(() => {
      failed = true;
    });

  const done = Promise.all(executors.map(guarded)).then((): MiningOutcome => {
    report(true);
    return {
      ...(found && !cancelled && !failed && { found }),
      ...(failed && !cancelled && { failed }),
      tried,
      elapsedMs: now() - began,
    };
  });

  return {
    done,
    cancel() {
      cancelled = true;
    },
  };
}
