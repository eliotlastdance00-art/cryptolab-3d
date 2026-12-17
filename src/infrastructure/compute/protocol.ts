import {
  COMPUTE_TASKS,
  type ComputeTask,
  type JobOutcome,
  type ReportShare,
} from '@application/index';

/** Page → worker. One worker runs one job at a time, so messages need no id. */
export interface JobRequest {
  readonly task: ComputeTask;
  readonly input: unknown;
}

/** Worker → page: any number of shares, then exactly one outcome. */
export type JobReply = { readonly share: number } | { readonly outcome: JobOutcome<unknown> };

/** Often enough to look alive, rare enough not to flood the page. */
const REPORT_MS = 100;

/** Runs one job on the current thread, whichever that is. A crash becomes "failed". */
export function runJob(
  { task, input }: JobRequest,
  onShare: ReportShare,
  now: () => number = () => performance.now(),
): JobOutcome<unknown> {
  let last = now();
  const report: ReportShare = (share) => {
    const t = now();
    if (t - last < REPORT_MS) return;
    last = t;
    onShare(share);
  };
  try {
    // `run` ties each input to its task, so this pairing is already checked.
    const compute = COMPUTE_TASKS[task] as (input: unknown, report: ReportShare) => unknown;
    return { kind: 'done', value: compute(input, report) };
  } catch {
    return { kind: 'failed' };
  }
}
