import { findCounterexample, integersFrom } from '@domain/logic';
import { message, type Message } from '../shared/Message';
import { fail, ok, type MessageResult } from '../shared/Result';
import type { Source } from '../shared/Source';

/** What looking at cases can tell: never that a claim is proved. */
export type Evidence =
  | { readonly kind: 'refuted'; readonly counterexample: bigint }
  /** Holds for every integer from `from` through `upTo`. Not a proof. */
  | { readonly kind: 'checked'; readonly from: bigint; readonly upTo: bigint };

/** How we know a statement, or that we do not. */
export type ClaimStatus =
  | Evidence
  | { readonly kind: 'proved'; readonly proof: Message; readonly source: Source }
  | { readonly kind: 'conjecture'; readonly source: Source }
  /** Widely repeated, and false. */
  | { readonly kind: 'myth'; readonly source: Source };

/** "`holds(n)` for every integer n ≥ from", which a learner can try to break. */
export interface IntegerClaim {
  readonly id: string;
  readonly statement: Message;
  readonly status: ClaimStatus;
  readonly from: bigint;
  readonly holds: (n: bigint) => boolean;
  /** The most cases one search may check, so it stays quick. */
  readonly maxCases: number;
  /** The largest case a learner may try by hand: some checks grow slow, or cannot be drawn. */
  readonly maxCase: bigint;
}

/**
 * Use case: check the claim from its first case through `upTo`. The result is
 * Evidence, a type without "proved", so a search can never pass for a proof.
 */
export function testClaim(claim: IntegerClaim, upTo: bigint): MessageResult<Evidence> {
  const { from, holds, maxCases } = claim;
  const last = from + BigInt(maxCases) - 1n;
  if (upTo < from || upTo > last) return fail(message('claim.error.range', { from, to: last }));
  const outcome = findCounterexample(integersFrom(from), holds, Number(upTo - from + 1n));
  return ok(
    outcome.kind === 'counterexample'
      ? { kind: 'refuted', counterexample: outcome.at }
      : { kind: 'checked', from, upTo },
  );
}

/** Use case: does one case of the learner's choosing break the claim? */
export function breaksClaim(claim: IntegerClaim, n: bigint): MessageResult<boolean> {
  const { from, maxCase } = claim;
  if (n < from || n > maxCase) return fail(message('claim.error.range', { from, to: maxCase }));
  return ok(!claim.holds(n));
}

/**
 * The one place a status turns into words, so every screen says the same and
 * "checked" always carries its bound and "not a proof".
 */
export function describeStatus(status: ClaimStatus): Message {
  switch (status.kind) {
    case 'proved':
      return message('claim.status.proved');
    case 'checked':
      return message('claim.status.checked', { from: status.from, upTo: status.upTo });
    case 'refuted':
      return message('claim.status.refuted', { n: status.counterexample });
    case 'conjecture':
      return message('claim.status.conjecture');
    case 'myth':
      return message('claim.status.myth');
  }
}
