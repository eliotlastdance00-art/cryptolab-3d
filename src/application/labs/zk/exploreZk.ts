import { randomStep } from '@domain/shared/random';
import {
  caveRound,
  cheaterSurvival,
  schnorrCommit,
  extractSecret,
  schnorrPublicKey,
  schnorrRespond,
  roundsForSoundness,
  simulateCommitment,
  TOY_SCHNORR,
  schnorrVerify,
  type CaveRound,
  type Side,
  type SchnorrVerification,
} from '@domain/zk';
import { fail, ok, type Result } from '../../shared/Result';
import type { HistogramBin } from '../pow/explorePow';

export type { CaveRound, Side } from '@domain/zk';

export const MAX_CAVE_ROUNDS = 30;
export const CROWD_SIZE = 1024;
export const CROWD_ROUNDS = 10;
export { roundsForSoundness };

/** Draws one uniform value from a pure PRNG state. */
function draw(state: number): { value: number; state: number } {
  return randomStep(state);
}

// ── Cave ────────────────────────────────────────────────────────────────────

export interface CaveSession {
  readonly knowsSecret: boolean;
  readonly rounds: readonly CaveRound[];
  readonly randomState: number;
}

export interface CaveSummary {
  readonly passed: number;
  readonly caught: boolean;
  /** Chance that a cheater survives the rounds passed so far: 2⁻ⁿ. */
  readonly cheaterChance: number;
  readonly finished: boolean;
}

export function startCave(knowsSecret: boolean, seed: number): CaveSession {
  return { knowsSecret, rounds: [], randomState: seed | 0 };
}

export function summarizeCave(session: CaveSession): CaveSummary {
  const caught = session.rounds.some((r) => !r.passed);
  const passed = session.rounds.filter((r) => r.passed).length;
  return {
    passed,
    caught,
    cheaterChance: cheaterSurvival(passed),
    finished: caught || session.rounds.length >= MAX_CAVE_ROUNDS,
  };
}

/** Pure: Peggy picks a branch, Victor a side; a finished session is returned as is. */
export function playCaveRound(session: CaveSession): CaveSession {
  if (summarizeCave(session).finished) return session;
  const a = draw(session.randomState);
  const b = draw(a.state);
  const side = (u: number): Side => (u < 0.5 ? 'A' : 'B');
  return {
    ...session,
    rounds: [...session.rounds, caveRound(session.knowsSecret, side(a.value), side(b.value))],
    randomState: b.state,
  };
}

/** Use case: 1024 cheaters enter the cave; count the survivors after every round. */
export function cheaterCrowd(seed: number): readonly HistogramBin[] {
  let state = seed | 0;
  let alive = CROWD_SIZE;
  const bins: HistogramBin[] = [];
  for (let round = 1; round <= CROWD_ROUNDS; round++) {
    let survivors = 0;
    for (let i = 0; i < alive; i++) {
      const r = draw(state);
      state = r.state;
      if (r.value < 0.5) survivors++;
    }
    alive = survivors;
    bins.push({
      from: round,
      to: round,
      observed: alive,
      expected: CROWD_SIZE * cheaterSurvival(round),
    });
  }
  return bins;
}

// ── Schnorr ─────────────────────────────────────────────────────────────────

export const SCHNORR_GROUP = TOY_SCHNORR;
export type ChallengeSpace = 'bit' | 'full';
export const challengeSize = (space: ChallengeSpace): bigint =>
  space === 'bit' ? 2n : SCHNORR_GROUP.q;

export interface SchnorrKeys {
  readonly secret: bigint;
  readonly publicKey: bigint;
}

export function schnorrKeys(secret: number): Result<SchnorrKeys> {
  const q = Number(SCHNORR_GROUP.q);
  if (!Number.isInteger(secret) || secret < 1 || secret >= q)
    return fail(`Gizlin san 1–${q - 1} aralygynda bolmaly.`);
  const x = BigInt(secret);
  return ok({ secret: x, publicKey: schnorrPublicKey(SCHNORR_GROUP, x) });
}

export interface SchnorrTranscript {
  readonly honest: boolean;
  readonly space: ChallengeSpace;
  /** Commitment t. */
  readonly commitment: bigint;
  /** The challenge a cheater bet on before committing. */
  readonly guess?: bigint;
  readonly challenge: bigint;
  readonly response: bigint;
  readonly verification: SchnorrVerification;
}

const below = (n: bigint, u: number) => BigInt(Math.floor(u * Number(n)));

/**
 * Use case: one identification round. The honest prover follows the protocol;
 * the cheater has no secret, so he bets on c, forges t with the simulator and
 * can answer only that one challenge.
 */
export function runSchnorrRound(
  keys: SchnorrKeys,
  honest: boolean,
  space: ChallengeSpace,
  randomState: number,
): { readonly transcript: SchnorrTranscript; readonly randomState: number } {
  const G = SCHNORR_GROUP;
  const size = challengeSize(space);
  const a = draw(randomState);
  const b = draw(a.state);
  const c = draw(b.state);
  const challenge = below(size, c.value);
  if (honest) {
    const nonce = below(G.q, a.value);
    const commitment = schnorrCommit(G, nonce);
    const response = schnorrRespond(G, nonce, challenge, keys.secret);
    return {
      transcript: {
        honest,
        space,
        commitment,
        challenge,
        response,
        verification: schnorrVerify(G, keys.publicKey, commitment, challenge, response),
      },
      randomState: c.state,
    };
  }
  const guess = below(size, a.value);
  const response = below(G.q, b.value);
  const commitment = simulateCommitment(G, keys.publicKey, guess, response);
  return {
    transcript: {
      honest,
      space,
      commitment,
      guess,
      challenge,
      response,
      verification: schnorrVerify(G, keys.publicKey, commitment, challenge, response),
    },
    randomState: c.state,
  };
}

export interface ExtractionView {
  readonly nonce: bigint;
  readonly commitment: bigint;
  readonly first: { readonly challenge: bigint; readonly response: bigint };
  readonly second: { readonly challenge: bigint; readonly response: bigint };
  readonly extracted: bigint;
}

/** Use case: a prover who reuses r for two challenges gives away x. */
export function nonceReuse(keys: SchnorrKeys, randomState: number): ExtractionView {
  const G = SCHNORR_GROUP;
  const a = draw(randomState);
  const b = draw(a.state);
  const nonce = below(G.q, a.value);
  const c1 = below(G.q, b.value);
  const c2 = (c1 + 1n + below(G.q - 1n, a.value)) % G.q;
  const first = { challenge: c1, response: schnorrRespond(G, nonce, c1, keys.secret) };
  const second = { challenge: c2, response: schnorrRespond(G, nonce, c2, keys.secret) };
  return {
    nonce,
    commitment: schnorrCommit(G, nonce),
    first,
    second,
    extracted: extractSecret(G, first, second),
  };
}
