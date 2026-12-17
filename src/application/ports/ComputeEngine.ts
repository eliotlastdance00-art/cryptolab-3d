import type { ComputeTask, ReportShare, TaskInput, TaskOutput } from '../compute/tasks';

/** How a job ended. A job always ends: it never leaves the learner waiting. */
export type JobOutcome<T> =
  | { readonly kind: 'done'; readonly value: T }
  | { readonly kind: 'cancelled' }
  /** The job crashed, or its worker could not start. */
  | { readonly kind: 'failed' };

export interface ComputeJob<T> {
  /** Never rejects. */
  readonly done: Promise<JobOutcome<T>>;
  /** Ends the job as "cancelled" at once; does nothing if it has already ended. */
  cancel(): void;
}

/** Port: runs heavy maths off the UI thread. Implemented in infrastructure (Web Workers). */
export interface ComputeEngine {
  /** How many jobs run side by side; the rest wait their turn. */
  readonly parallelism: number;
  run<K extends ComputeTask>(
    task: K,
    input: TaskInput<K>,
    onProgress?: ReportShare,
  ): ComputeJob<TaskOutput<K>>;
}
