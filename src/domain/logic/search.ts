import { invariant } from '../shared/DomainError';

/**
 * Looking for a counterexample to "this holds for every x in the domain".
 * One counterexample settles the claim; finding none only tells how far we looked.
 */
export type SearchOutcome<T> =
  | { readonly kind: 'counterexample'; readonly at: T; readonly tried: number }
  | {
      readonly kind: 'none';
      /** The last case checked; undefined when the domain was empty. */
      readonly last: T | undefined;
      readonly tried: number;
      /** The whole domain was checked: for a finite domain that is a proof by cases. */
      readonly exhausted: boolean;
    };

/** Tries cases in order, at most `limit` of them, and stops at the first that fails. */
export function findCounterexample<T>(
  domain: Iterable<T>,
  holds: (x: T) => boolean,
  limit: number,
): SearchOutcome<T> {
  invariant(Number.isSafeInteger(limit) && limit > 0, `search limit must be a positive integer`);
  let tried = 0;
  let last: T | undefined;
  for (const x of domain) {
    // One more case exists, so stopping here leaves the domain unfinished.
    if (tried === limit) return { kind: 'none', last, tried, exhausted: false };
    tried++;
    if (!holds(x)) return { kind: 'counterexample', at: x, tried };
    last = x;
  }
  return { kind: 'none', last, tried, exhausted: true };
}

/** from, from + 1, … without end. */
export function* integersFrom(from: bigint): Generator<bigint, never> {
  for (let n = from; ; n++) yield n;
}
