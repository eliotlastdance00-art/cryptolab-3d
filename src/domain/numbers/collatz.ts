import { invariant } from '../shared/DomainError';

/** Far above what any n below 2⁷¹ needs in this app; reaching it means a bug, not a discovery. */
const MAX_STEPS = 100_000;

/** n, then n/2 when even and 3n + 1 when odd, until it reaches 1. */
export function collatzPath(n: bigint): readonly bigint[] {
  invariant(n >= 1n, `n must be ≥ 1: ${n}`);
  const path = [n];
  for (let x = n; x !== 1n; path.push(x)) {
    invariant(path.length <= MAX_STEPS, `no end after ${MAX_STEPS} steps from ${n}`);
    x = x % 2n === 0n ? x / 2n : 3n * x + 1n;
  }
  return path;
}
