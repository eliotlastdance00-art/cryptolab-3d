import { runExperiment } from '../labs/pow/explorePow';
import { computeDigits, type PiFormula } from '../labs/digits/digits';
import { mineChunk, type ChunkRequest } from './mineChunk';

/** Tells the page how much of the job is done, from 0 to 1. */
export type ReportShare = (share: number) => void;

/**
 * The heavy jobs a ComputeEngine can run. A function cannot be sent to a Web
 * Worker, so both sides know the jobs by name and only send data: inputs and
 * results must survive structured cloning (plain objects, numbers, bigints).
 */
export const COMPUTE_TASKS = {
  'mine-chunk': ({ job, start, count }: ChunkRequest) => mineChunk(job, start, count),
  'pow-experiment': (
    { bits, trials, seed }: { bits: number; trials: number; seed: number },
    report: ReportShare,
  ) => runExperiment(bits, trials, seed, report),
  'pi-digits': (
    { formula, decimals }: { formula: PiFormula; decimals: number },
    report: ReportShare,
  ) => computeDigits(formula, decimals, report),
} satisfies Record<string, (input: never, report: ReportShare) => unknown>;

export type ComputeTask = keyof typeof COMPUTE_TASKS;
export type TaskInput<K extends ComputeTask> = Parameters<(typeof COMPUTE_TASKS)[K]>[0];
export type TaskOutput<K extends ComputeTask> = ReturnType<(typeof COMPUTE_TASKS)[K]>;
