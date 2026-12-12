import { invariant } from '../shared/DomainError';

/**
 * Double-spend probabilities for an attacker holding a share q of the hash rate
 * against a merchant who waits for z confirmations (Nakamoto 2008, §11).
 *
 * Convention (as in the whitepaper): the attacker succeeds once his secret chain
 * is at least as long as the honest one after the merchant saw z blocks.
 * Every sum is taken over positive terms in log space, so tiny probabilities
 * keep full relative precision instead of vanishing in `1 − Σ`.
 */

export const MAX_CONFIRMATIONS = 1000;

const logFactorials: number[] = [0];
function logFactorial(n: number): number {
  for (let i = logFactorials.length; i <= n; i++) {
    logFactorials.push((logFactorials[i - 1] ?? 0) + Math.log(i));
  }
  return logFactorials[n] ?? 0;
}

function checkInputs(q: number, z: number) {
  invariant(Number.isFinite(q) && q >= 0 && q <= 1, `q [0, 1] aralygynda bolmaly: ${q}`);
  invariant(
    Number.isInteger(z) && z >= 0 && z <= MAX_CONFIRMATIONS,
    `z 0–${MAX_CONFIRMATIONS} aralygynda bitin san bolmaly: ${z}`,
  );
}

/** Gambler's ruin: chance to ever close a gap of z blocks, (q/p)^z when q < p. */
export function catchUpProbability(q: number, z: number): number {
  checkInputs(q, z);
  const p = 1 - q;
  if (q >= p || z === 0) return 1;
  return (q / p) ** z;
}

/** Sum exp(logTerm(k)) for k = from, from+1, … until the terms are negligible past `peak`. */
function tailSum(from: number, peak: number, logTerm: (k: number) => number): number {
  let sum = 0;
  for (let k = from; ; k++) {
    const term = Math.exp(logTerm(k));
    sum += term;
    if (k > peak && (term === 0 || term < sum * 1e-17)) return sum;
  }
}

/**
 * Nakamoto's estimate: the attacker's progress while the honest chain mines z
 * blocks is approximated by a Poisson variable with mean λ = z·q/p.
 */
export function nakamotoProbability(q: number, z: number): number {
  checkInputs(q, z);
  const p = 1 - q;
  if (q >= p || z === 0) return 1;
  if (q === 0) return 0;
  const lambda = (z * q) / p;
  const logR = Math.log(q / p);
  const logPoisson = (k: number) => -lambda + k * Math.log(lambda) - logFactorial(k);
  let caughtUp = 0;
  for (let k = 0; k <= z; k++) caughtUp += Math.exp(logPoisson(k) + (z - k) * logR);
  return Math.min(1, caughtUp + tailSum(z + 1, lambda, logPoisson));
}

/**
 * Exact probability (Grunspan & Pérez-Marco, 2017): the attacker's progress is
 * negative binomial, P(K = k) = C(k+z−1, k)·p^z·q^k, giving
 * P = 1 − Σ_{k<z} (p^z q^k − q^z p^k)·C(k+z−1, k).
 */
export function exactProbability(q: number, z: number): number {
  checkInputs(q, z);
  const p = 1 - q;
  if (q >= p || z === 0) return 1;
  if (q === 0) return 0;
  const logP = Math.log(p);
  const logQ = Math.log(q);
  const logNegBinomial = (k: number) =>
    logFactorial(k + z - 1) - logFactorial(k) - logFactorial(z - 1) + z * logP + k * logQ;
  let caughtUp = 0;
  for (let k = 0; k < z; k++) caughtUp += Math.exp(logNegBinomial(k) + (z - k) * (logQ - logP));
  return Math.min(1, caughtUp + tailSum(z, (z * q) / p, logNegBinomial));
}

export type ProbabilityModel = (q: number, z: number) => number;

/** Fewest confirmations that push the attack probability below `risk`; undefined when q ≥ ½. */
export function confirmationsNeeded(
  q: number,
  risk: number,
  model: ProbabilityModel = exactProbability,
): number | undefined {
  invariant(risk > 0 && risk < 1, `Töwekgelçilik (0, 1) aralygynda bolmaly: ${risk}`);
  if (q >= 0.5) return undefined;
  for (let z = 0; z <= MAX_CONFIRMATIONS; z++) if (model(q, z) < risk) return z;
  return undefined;
}
