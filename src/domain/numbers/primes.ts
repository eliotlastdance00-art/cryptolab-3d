import { invariant } from '../shared/DomainError';

/**
 * The smallest prime factor of n ≥ 2, by trial division up to √n. It is also
 * the evidence for a counterexample: "1681 = 41 · 41" convinces, "not prime"
 * does not. Exact, and slow on purpose-built large primes: meant for n ≲ 10¹².
 */
export function smallestFactor(n: bigint): bigint {
  invariant(n >= 2n, `n must be ≥ 2: ${n}`);
  if (n % 2n === 0n) return 2n;
  for (let d = 3n; d * d <= n; d += 2n) if (n % d === 0n) return d;
  return n;
}

export const isPrime = (n: bigint): boolean => n >= 2n && smallestFactor(n) === n;

/** Euler's polynomial n² + n + 41: prime for n = 0…39, then 40² + 40 + 41 = 41². */
export const eulerPolynomial = (n: bigint): bigint => n * n + n + 41n;
