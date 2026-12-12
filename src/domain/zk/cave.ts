import { invariant } from '../shared/DomainError';

/**
 * The Ali Baba cave (Quisquater et al., 1989): a ring-shaped cave with a magic
 * door at the back. Peggy enters branch A or B unseen; Victor shouts which side
 * she must come out of. Knowing the password she can always comply (through the
 * door if needed); without it she only succeeds when she guessed his call.
 */
export type Side = 'A' | 'B';

export interface CaveRound {
  readonly entered: Side;
  readonly challenge: Side;
  /** Peggy had to open the magic door to come back on the other side. */
  readonly usedDoor: boolean;
  readonly passed: boolean;
}

export function caveRound(knowsSecret: boolean, entered: Side, challenge: Side): CaveRound {
  const sameSide = entered === challenge;
  return {
    entered,
    challenge,
    usedDoor: !sameSide && knowsSecret,
    passed: sameSide || knowsSecret,
  };
}

/** Soundness error: a cheater survives n independent rounds with probability 2⁻ⁿ. */
export function cheaterSurvival(rounds: number): number {
  invariant(
    Number.isInteger(rounds) && rounds >= 0,
    `Tapgyr sany otrisatel däl bitin san bolmaly: ${rounds}`,
  );
  return 2 ** -rounds;
}

/** Fewest rounds that push the cheater's chance below `epsilon`. */
export function roundsForSoundness(epsilon: number): number {
  invariant(epsilon > 0 && epsilon < 1, `ε (0, 1) aralygynda bolmaly: ${epsilon}`);
  return Math.ceil(-Math.log2(epsilon) - 1e-12);
}
