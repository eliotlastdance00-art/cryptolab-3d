import type {
  ComputeEngine,
  ComputeJob,
  ComputeTask,
  JobOutcome,
  ReportShare,
  TaskInput,
  TaskOutput,
} from '@application/index';
import { runJob } from './protocol';

/**
 * Fallback without Web Workers (old browsers, tests): one job per turn of this
 * thread. A job that has started cannot be stopped, only one that has not.
 */
export class InlineComputeEngine implements ComputeEngine {
  readonly parallelism = 1;

  run<K extends ComputeTask>(
    task: K,
    input: TaskInput<K>,
    onProgress: ReportShare = () => undefined,
  ): ComputeJob<TaskOutput<K>> {
    let cancel: () => void = () => undefined;
    const done = new Promise<JobOutcome<unknown>>((resolve) => {
      const turn = setTimeout(() => resolve(runJob({ task, input }, onProgress)), 0);
      cancel = () => {
        clearTimeout(turn);
        resolve({ kind: 'cancelled' });
      };
    });
    return { done: done as Promise<JobOutcome<TaskOutput<K>>>, cancel };
  }
}
