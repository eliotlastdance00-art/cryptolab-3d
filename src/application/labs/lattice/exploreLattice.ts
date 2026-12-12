import {
  babaiRound,
  closestVector,
  determinant,
  hadamardRatio,
  lll,
  lweDecrypt,
  lweEncrypt,
  lweKeyGen,
  pointsInBox,
  randomSubset,
  solveLinearMod,
  transformBasis,
  vecNorm,
  type Basis3,
  type CvpAnswer,
  type LweCiphertext,
  type LweDecryption,
  type LweKeys,
  type LweParams,
  type Vec3,
} from '@domain/lattice';
import { createRandom } from '@domain/shared/random';
import { fail, ok, type Result } from '../../shared/Result';

export type {
  Basis3,
  CvpAnswer,
  LweCiphertext,
  LweDecryption,
  LweKeys,
  LweParams,
  Vec3,
} from '@domain/lattice';

// ── Lattice ─────────────────────────────────────────────────────────────────

/** Short and nearly orthogonal: the private "trapdoor" basis. */
export const GOOD_BASIS: Basis3 = [
  [3, 1, 0],
  [-1, 3, 0],
  [0, 0, 3],
];
/** The same lattice through a unimodular change: long, almost parallel vectors. */
export const BAD_BASIS: Basis3 = transformBasis(
  [
    [2, 3, 1],
    [3, 5, 2],
    [1, 2, 2],
  ],
  GOOD_BASIS,
);
export const BOX_HALF = 6;
const MAX_ENTRY = 60;

export interface BasisView {
  readonly basis: Basis3;
  readonly determinant: number;
  readonly hadamard: number;
  readonly lengths: readonly number[];
}

export function viewBasis(basis: Basis3): BasisView {
  return {
    basis,
    determinant: Math.abs(determinant(basis)),
    hadamard: hadamardRatio(basis),
    lengths: basis.map(vecNorm),
  };
}

/** Random elementary steps bᵢ ← bᵢ + k·bⱼ: same lattice, usually a worse basis. */
export function scrambleBasis(basis: Basis3, seed: number, steps = 3): Basis3 {
  const random = createRandom(seed);
  let b = basis;
  for (let s = 0; s < steps; s++) {
    const i = Math.floor(random() * 3);
    const j = (i + 1 + Math.floor(random() * 2)) % 3;
    const k = [-2, -1, 1, 2][Math.floor(random() * 4)] ?? 1;
    const u = [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ];
    (u[i] as number[])[j] = k;
    const next = transformBasis(u as unknown as Basis3, b);
    if (next.every((row) => row.every((x) => Math.abs(x) <= MAX_ENTRY))) b = next;
  }
  return b;
}

export const reduceBasis = (basis: Basis3): Basis3 => lll(basis);
export const latticePoints = (basis: Basis3): Vec3[] => pointsInBox(basis, BOX_HALF);

export interface CvpView {
  readonly target: Vec3;
  readonly babai: CvpAnswer;
  readonly closest: CvpAnswer;
  /** Babai's rounding found a closest point. */
  readonly correct: boolean;
}

export function randomTarget(seed: number): Vec3 {
  const random = createRandom(seed);
  const c = () => Math.round((random() * 8 - 4) * 10) / 10;
  return [c(), c(), c()];
}

/** Use case: decode a noisy point with the current basis (the GGH trapdoor idea). */
export function solveCvp(basis: Basis3, target: Vec3): CvpView {
  const babai = babaiRound(basis, target);
  const closest = closestVector(basis, target);
  return { target, babai, closest, correct: babai.distance - closest.distance < 1e-9 };
}

// ── LWE ─────────────────────────────────────────────────────────────────────

export const LWE_SHAPE = { n: 4, m: 10, q: 97 } as const;
export const MAX_NOISE = 24;
export const EXPERIMENT_TRIALS = 100;

export interface LweSetup {
  readonly params: LweParams;
  readonly keys: LweKeys;
}

export function lweSetup(noise: number, seed: number): Result<LweSetup> {
  if (!Number.isInteger(noise) || noise < 0 || noise > MAX_NOISE)
    return fail(`Ses 0–${MAX_NOISE} aralygynda bolmaly.`);
  const params = { ...LWE_SHAPE, noise };
  return ok({ params, keys: lweKeyGen(params, createRandom(seed)) });
}

export interface LweMessage {
  readonly bit: 0 | 1;
  readonly ciphertext: LweCiphertext;
  readonly decryption: LweDecryption;
  readonly correct: boolean;
}

/** Use case: encrypt one bit with a random subset of public rows, then decrypt it. */
export function sendBit(setup: LweSetup, bit: 0 | 1, seed: number): LweMessage {
  const ciphertext = lweEncrypt(
    setup.params,
    setup.keys,
    bit,
    randomSubset(setup.params.m, createRandom(seed)),
  );
  const decryption = lweDecrypt(setup.params, setup.keys.secret, ciphertext);
  return { bit, ciphertext, decryption, correct: decryption.bit === bit };
}

/** Use case: encrypt many random bits and count decryption failures. */
export function noiseExperiment(setup: LweSetup, seed: number) {
  const random = createRandom(seed);
  let errors = 0;
  for (let i = 0; i < EXPERIMENT_TRIALS; i++) {
    const bit: 0 | 1 = random() < 0.5 ? 0 : 1;
    if (!sendBit(setup, bit, Math.floor(random() * 2 ** 31)).correct) errors++;
  }
  return { trials: EXPERIMENT_TRIALS, errors };
}

export interface LinearAttackView {
  readonly recovered: readonly number[] | undefined;
  readonly success: boolean;
}

/** Use case: an attacker solves A·s = b by Gaussian elimination, ignoring the noise. */
export function linearAttack(setup: LweSetup): LinearAttackView {
  const recovered = solveLinearMod(setup.keys.a, setup.keys.b, setup.params.q);
  return {
    recovered,
    success: recovered !== undefined && recovered.join() === setup.keys.secret.join(),
  };
}
