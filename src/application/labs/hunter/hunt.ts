import { breaksClaim, testClaim, type Evidence } from '../../claims/Claim';
import type { MessageResult } from '../../shared/Result';
import { ok } from '../../shared/Result';
import type { HunterClaim } from './claims';

export const PREDICTIONS = ['always', 'fails', 'unsure'] as const;
export type Prediction = (typeof PREDICTIONS)[number];

/** The learner's answer to "nothing broke it: what do we know now?" */
export const VERDICTS = ['proved', 'checked'] as const;
export type Verdict = (typeof VERDICTS)[number];

export interface Trial {
  readonly n: bigint;
  readonly breaks: boolean;
}

/** How far the learner is with one claim. Each step keeps what came before. */
export interface Hunt {
  readonly prediction?: Prediction;
  /** Cases tried by hand, oldest first, each once. */
  readonly trials: readonly Trial[];
  /** What the computer's search found. */
  readonly evidence?: Evidence;
  readonly verdict?: Verdict;
}

export const NEW_HUNT: Hunt = { trials: [] };

export function tryCase(claim: HunterClaim, hunt: Hunt, n: bigint): MessageResult<Hunt> {
  const result = breaksClaim(claim, n);
  if (!result.ok) return result;
  const others = hunt.trials.filter((t) => t.n !== n);
  return ok({ ...hunt, trials: [...others, { n, breaks: result.value }] });
}

/** The computer checks as many cases as the claim allows, from the first one on. */
export function searchCases(claim: HunterClaim, hunt: Hunt): MessageResult<Hunt> {
  const result = testClaim(claim, claim.from + BigInt(claim.maxCases) - 1n);
  return result.ok ? ok({ ...hunt, evidence: result.value }) : result;
}

export const foundCounterexample = (hunt: Hunt): boolean =>
  hunt.evidence?.kind === 'refuted' || hunt.trials.some((t) => t.breaks);

/** Nothing broke the claim: now the learner must say what that is worth. */
export const asksVerdict = (hunt: Hunt): boolean =>
  hunt.evidence?.kind === 'checked' && !foundCounterexample(hunt);

/** The truth is shown once the claim is broken, or the learner has judged the evidence. */
export const isSettled = (hunt: Hunt): boolean =>
  foundCounterexample(hunt) || hunt.verdict !== undefined;

export type PredictionResult = 'right' | 'wrong' | 'unsure' | 'open';

/** The prediction against what is known. On an open question nobody can be right yet. */
export function judgePrediction(claim: HunterClaim, prediction: Prediction): PredictionResult {
  if (claim.status.kind === 'conjecture') return 'open';
  if (prediction === 'unsure') return 'unsure';
  return (claim.status.kind === 'proved') === (prediction === 'always') ? 'right' : 'wrong';
}

/** "1 681" or "1,681" → 1681n; undefined when it is not a whole number. */
export function parseWhole(text: string): bigint | undefined {
  const digits = text.replace(/[\s.,]/g, '');
  return /^\d{1,40}$/.test(digits) ? BigInt(digits) : undefined;
}
