import type {
  ComputeEngine,
  ComputeJob,
  MiningEngine,
  MiningJob,
  MiningProgress,
  MiningRun,
} from '@application/index';
import { runScheduled, type ChunkExecutor } from './chunkRunner';

/** Adapter: a nonce search is many small jobs of the general ComputeEngine. */
export class ChunkedMiningEngine implements MiningEngine {
  constructor(private readonly compute: ComputeEngine) {}

  get parallelism() {
    return this.compute.parallelism;
  }

  start(job: MiningJob, onProgress: (p: MiningProgress) => void): MiningRun {
    const active = new Set<ComputeJob<unknown>>();
    const stopAll = () => active.forEach((chunk) => chunk.cancel());

    const hashChunk: ChunkExecutor = async (j, start, count) => {
      const chunk = this.compute.run('mine-chunk', { job: j, start, count });
      active.add(chunk);
      const outcome = await chunk.done;
      active.delete(chunk);
      if (outcome.kind === 'failed') {
        stopAll();
        throw new Error('A chunk of the nonce search failed.');
      }
      return outcome.kind === 'done' ? outcome.value : undefined;
    };

    const lanes = Array.from({ length: this.parallelism }, () => hashChunk);
    const run = runScheduled(job, lanes, onProgress);
    return {
      done: run.done,
      cancel() {
        run.cancel();
        stopAll();
      },
    };
  }
}
