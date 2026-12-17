import { computePi, findInDecimals, type PiFormula } from '@domain/numbers';
import type { ReportShare } from '../../compute/tasks';

export type { PiFormula };

/** Sizes on offer. A test checks each one against digits from an independent program. */
export const DIGIT_SIZES = [100, 1_000, 10_000, 100_000] as const;
export type DigitSize = (typeof DIGIT_SIZES)[number];

/** Use case: π to so many decimals. Heavy from 10,000 up, so the page runs it as a job. */
export const computeDigits = (
  formula: PiFormula,
  decimals: number,
  onProgress?: ReportShare,
): string => computePi(formula, decimals, onProgress && { onProgress });

/** Small enough to compute twice while a slider moves. */
export const CHECK_DECIMALS = 1_000;
/** Without its first term the sum is nowhere near π; 1,000 decimals take more than 700 terms. */
export const MIN_SKIPPED_TERM = 2;
export const MAX_SKIPPED_TERM = 700;
/** Puts the first wrong decimal at 528, where W. Shanks' famous calculation went wrong. */
export const SHANKS_TERM = 377;

export interface CrossCheck {
  readonly machin: string;
  readonly gauss: string;
  /** The first decimal (from 1) where the two differ; undefined when they agree to the end. */
  readonly differsAt: number | undefined;
}

/**
 * Use case: the same decimals by two formulas. With `skippedTerm`, one term of
 * the first is left out, as a person or a faulty machine might do.
 */
export function crossCheck(skippedTerm?: number): CrossCheck {
  const machin = computePi('machin', CHECK_DECIMALS, { skipTerm: skippedTerm });
  const gauss = computePi('gauss', CHECK_DECIMALS);
  const at = [...gauss].findIndex((digit, i) => digit !== machin[i]);
  // Before the decimals come "3" and the point.
  return { machin, gauss, differsAt: at < 0 ? undefined : at - 1 };
}

export const MAX_RUN_LENGTH = 10;

/** Use case: look for a run of digits among the decimals computed so far. */
export function searchDigits(pi: string, run: string): number | undefined {
  return /^\d+$/.test(run) ? findInDecimals(pi, run) : undefined;
}
