import { invariant } from '../shared/DomainError';

/** ⌊√n⌋ exactly, for any size of n (Newton's method on integers). */
export function integerSqrt(n: bigint): bigint {
  invariant(n >= 0n, `n must be ≥ 0: ${n}`);
  if (n < 2n) return n;
  // Start at a power of two above √n; from there the steps only go down.
  let x = 1n << BigInt(Math.ceil(n.toString(2).length / 2));
  for (;;) {
    const next = (x + n / x) >> 1n;
    if (next >= x) return x;
    x = next;
  }
}

export const isSquare = (n: bigint): boolean => n >= 0n && integerSqrt(n) ** 2n === n;

/** 1 + 3 + 5 + …, the first n odd numbers, really added up. */
export function sumOfOdds(n: bigint): bigint {
  let sum = 0n;
  for (let i = 0n; i < n; i++) sum += 2n * i + 1n;
  return sum;
}
