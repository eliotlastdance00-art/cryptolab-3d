import type { MiningEngine, MiningJob, MiningProgress, MiningRun } from '@application/index';
import { runChunk, runScheduled, type ChunkExecutor, type ChunkResult } from './chunkRunner';

/** Leaves one core for the page and the 3D scene; at most 8 workers. */
const defaultParallelism = () =>
  Math.max(1, Math.min(8, (globalThis.navigator?.hardwareConcurrency ?? 2) - 1));

/**
 * Adapter: mines in a pool of Web Workers, so the 3D scene keeps its frame rate.
 * Workers are created on first use and reused between runs.
 */
export class WorkerMiningEngine implements MiningEngine {
  private workers: Worker[] = [];
  private seq = 0;
  private readonly pending = new Map<number, (r: ChunkResult) => void>();

  constructor(readonly parallelism: number = defaultParallelism()) {}

  private pool(): Worker[] {
    if (this.workers.length === 0) {
      this.workers = Array.from({ length: this.parallelism }, () => {
        const w = new Worker(new URL('./miner.worker.ts', import.meta.url), { type: 'module' });
        w.onmessage = (e: MessageEvent<{ id: number; result: ChunkResult }>) => {
          this.pending.get(e.data.id)?.(e.data.result);
          this.pending.delete(e.data.id);
        };
        return w;
      });
    }
    return this.workers;
  }

  start(job: MiningJob, onProgress: (p: MiningProgress) => void): MiningRun {
    const executors: ChunkExecutor[] = this.pool().map(
      (w) => (j, start, count) =>
        new Promise<ChunkResult>((resolve) => {
          const id = ++this.seq;
          this.pending.set(id, resolve);
          w.postMessage({ id, job: j, start, count });
        }),
    );
    return runScheduled(job, executors, onProgress);
  }
}

/** Fallback without Web Workers (old browsers, tests): one lane on this thread, yielding between chunks. */
export class InlineMiningEngine implements MiningEngine {
  readonly parallelism = 1;
  start(job: MiningJob, onProgress: (p: MiningProgress) => void): MiningRun {
    const exec: ChunkExecutor = (j, start, count) =>
      new Promise((resolve) => setTimeout(() => resolve(runChunk(j, start, count)), 0));
    return runScheduled(job, [exec], onProgress);
  }
}

export const createMiningEngine = (): MiningEngine =>
  typeof Worker === 'undefined' ? new InlineMiningEngine() : new WorkerMiningEngine();
