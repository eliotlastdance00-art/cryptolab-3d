import type {
  ComputeEngine,
  ComputeJob,
  ComputeTask,
  JobOutcome,
  ReportShare,
  TaskInput,
  TaskOutput,
} from '@application/index';
import type { JobReply, JobRequest } from './protocol';

/** The part of a Web Worker this engine uses. */
export type ComputeWorker = Pick<
  Worker,
  'postMessage' | 'terminate' | 'onmessage' | 'onerror' | 'onmessageerror'
>;

const spawnWorker = (): ComputeWorker =>
  new Worker(new URL('./compute.worker.ts', import.meta.url), { type: 'module' });

/** Leaves one core for the page and the 3D scene; at most 8 workers. */
const defaultParallelism = () =>
  Math.max(1, Math.min(8, (globalThis.navigator?.hardwareConcurrency ?? 2) - 1));

interface Pending {
  readonly request: JobRequest;
  readonly onShare: ReportShare;
  readonly settle: (outcome: JobOutcome<unknown>) => void;
  /** Set while the job runs; a waiting job has none. */
  worker?: ComputeWorker;
}

/**
 * Adapter: one Web Worker per running job, so cancelling can stop the maths
 * itself by ending its worker. Workers start on first use; those that finish
 * normally are kept for the next job.
 */
export class WorkerComputeEngine implements ComputeEngine {
  private readonly idle: ComputeWorker[] = [];
  private readonly waiting: Pending[] = [];
  private running = 0;

  constructor(
    readonly parallelism: number = defaultParallelism(),
    private readonly spawn: () => ComputeWorker = spawnWorker,
  ) {}

  run<K extends ComputeTask>(
    task: K,
    input: TaskInput<K>,
    onProgress: ReportShare = () => undefined,
  ): ComputeJob<TaskOutput<K>> {
    let cancel: () => void = () => undefined;
    const done = new Promise<JobOutcome<unknown>>((resolve) => {
      const job: Pending = { request: { task, input }, onShare: onProgress, settle: resolve };
      cancel = () => this.cancel(job);
      this.waiting.push(job);
    });
    this.startWaiting();
    return { done: done as Promise<JobOutcome<TaskOutput<K>>>, cancel };
  }

  private startWaiting() {
    while (this.running < this.parallelism) {
      const job = this.waiting.shift();
      if (!job) return;
      this.start(job);
    }
  }

  private start(job: Pending) {
    this.running++;
    try {
      const worker = this.idle.pop() ?? this.spawn();
      job.worker = worker;
      worker.onmessage = ({ data }: MessageEvent<JobReply>) => {
        if ('share' in data) job.onShare(data.share);
        else this.finish(job, data.outcome, true);
      };
      // The script did not load, the worker crashed, or its answer was unreadable.
      worker.onerror = worker.onmessageerror = () => this.finish(job, { kind: 'failed' }, false);
      worker.postMessage(job.request);
    } catch {
      this.finish(job, { kind: 'failed' }, false);
    }
  }

  private finish(job: Pending, outcome: JobOutcome<unknown>, reusable: boolean) {
    const { worker } = job;
    delete job.worker;
    if (worker) {
      worker.onmessage = worker.onerror = worker.onmessageerror = null;
      if (reusable) this.idle.push(worker);
      else worker.terminate();
    }
    this.running--;
    job.settle(outcome);
    this.startWaiting();
  }

  private cancel(job: Pending) {
    const place = this.waiting.indexOf(job);
    if (place >= 0) {
      this.waiting.splice(place, 1);
      job.settle({ kind: 'cancelled' });
    } else if (job.worker) {
      this.finish(job, { kind: 'cancelled' }, false);
    }
  }
}
