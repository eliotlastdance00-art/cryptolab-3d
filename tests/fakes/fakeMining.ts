import {
  GENESIS,
  type MiningEngine,
  type MiningJob,
  type MiningProgress,
} from '@application/index';

/** Finds the genesis nonce at once (if it is in range), after one progress report. */
export class FakeMiningEngine implements MiningEngine {
  readonly parallelism = 2;
  readonly jobs: MiningJob[] = [];
  /** When set, the next search breaks off instead. */
  failNext = false;
  start(job: MiningJob, onProgress: (p: MiningProgress) => void) {
    this.jobs.push(job);
    if (this.failNext) {
      this.failNext = false;
      const done = Promise.resolve({ failed: true, tried: 0, elapsedMs: 0 });
      return { done, cancel: () => undefined };
    }
    const tried = GENESIS.nonce - job.start + 1;
    onProgress({ tried, hashrate: 1_000_000, bestZeroBits: 43, samples: [3, 12, 43] });
    const inRange = job.start <= GENESIS.nonce && GENESIS.nonce < job.end;
    return {
      done: Promise.resolve({
        ...(inRange && { found: { nonce: GENESIS.nonce, hash: GENESIS.hash } }),
        tried,
        elapsedMs: 1000,
      }),
      cancel: () => undefined,
    };
  }
}
