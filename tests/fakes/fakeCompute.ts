import {
  COMPUTE_TASKS,
  type ComputeEngine,
  type ComputeJob,
  type ComputeTask,
  type JobOutcome,
  type ReportShare,
  type TaskInput,
  type TaskOutput,
} from '@application/index';

interface FakeJob {
  readonly task: ComputeTask;
  readonly input: unknown;
  readonly report: ReportShare;
  readonly settle: (outcome: JobOutcome<unknown>) => void;
  outcome?: JobOutcome<unknown>;
}

/**
 * Keeps every job it was given. "run" does the real maths at once, "fail"
 * fails every job, and "hold" leaves each one open for the test to settle.
 */
export class FakeComputeEngine implements ComputeEngine {
  readonly parallelism = 2;
  readonly jobs: FakeJob[] = [];

  constructor(public behaviour: 'run' | 'fail' | 'hold' = 'run') {}

  run<K extends ComputeTask>(
    task: K,
    input: TaskInput<K>,
    onProgress: ReportShare = () => undefined,
  ): ComputeJob<TaskOutput<K>> {
    let resolve: (outcome: JobOutcome<unknown>) => void = () => undefined;
    const done = new Promise<JobOutcome<unknown>>((r) => (resolve = r));
    const job: FakeJob = {
      task,
      input,
      report: onProgress,
      settle(outcome) {
        if (job.outcome) return;
        job.outcome = outcome;
        resolve(outcome);
      },
    };
    this.jobs.push(job);
    const compute = COMPUTE_TASKS[task] as (input: unknown, report: ReportShare) => unknown;
    if (this.behaviour === 'run')
      job.settle({ kind: 'done', value: compute(input, () => undefined) });
    if (this.behaviour === 'fail') job.settle({ kind: 'failed' });
    return {
      done: done as Promise<JobOutcome<TaskOutput<K>>>,
      cancel: () => job.settle({ kind: 'cancelled' }),
    };
  }
}
