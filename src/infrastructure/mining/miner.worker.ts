/// <reference lib="webworker" />
import { runChunk } from './chunkRunner';
import type { MiningJob } from '@application/index';

/** One chunk per message: the pool sends { id, job, start, count }, gets the result back. */
self.onmessage = (
  e: MessageEvent<{ id: number; job: MiningJob; start: number; count: number }>,
) => {
  const { id, job, start, count } = e.data;
  self.postMessage({ id, result: runChunk(job, start, count) });
};
