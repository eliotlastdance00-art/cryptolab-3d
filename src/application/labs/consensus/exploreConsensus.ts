import {
  addBlock,
  catchUpProbability,
  confirmationsNeeded,
  exactProbability,
  minerFor,
  nakamotoProbability,
  simulateAttack,
  startRace,
  type RaceState,
} from '@domain/consensus';
import { createRandom, randomStep } from '@domain/shared/random';
import { fail, ok, type Result } from '../../shared/Result';

export type { Miner, RaceOutcome, RaceState } from '@domain/consensus';

export const MIN_SHARE = 0.01;
export const MAX_SHARE = 0.6;
export const MAX_RACE_CONFIRMATIONS = 12;
export const CURVE_CONFIRMATIONS = 30;
/** Risk the whitepaper solves for: P < 0.1%. */
export const SAFE_RISK = 0.001;
/** In the animation the attacker quits this many blocks past z behind; keeps races short. */
export const RACE_GIVE_UP_MARGIN = 6;
/** Monte Carlo quits much later so truncation bias stays below (q/p)^80. */
const SIMULATION_GIVE_UP_MARGIN = 80;
export const MAX_SIMULATIONS = 5000;
export const WHITEPAPER_SHARES = [0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45] as const;

function validate(q: number, z: number, maxZ: number): string | undefined {
  if (!Number.isFinite(q) || q < MIN_SHARE || q > MAX_SHARE)
    return `Hüjümçiniň paýy ${MIN_SHARE * 100}–${MAX_SHARE * 100}% bolmaly.`;
  if (!Number.isInteger(z) || z < 0 || z > maxZ) return `Tassyklama sany 0–${maxZ} bolmaly.`;
  return undefined;
}

export interface AttackView {
  readonly q: number;
  readonly z: number;
  readonly exact: number;
  readonly nakamoto: number;
  /** Chance to close a z-block gap from scratch (gambler's ruin). */
  readonly catchUp: number;
  /** Confirmations for P < 0.1%; undefined once the attacker holds the majority. */
  readonly safeConfirmations: number | undefined;
  readonly majority: boolean;
}

/** Use case: how likely is a double spend against z confirmations? */
export function exploreAttack(q: number, z: number): Result<AttackView> {
  const error = validate(q, z, CURVE_CONFIRMATIONS);
  if (error) return fail(error);
  return ok({
    q,
    z,
    exact: exactProbability(q, z),
    nakamoto: nakamotoProbability(q, z),
    catchUp: catchUpProbability(q, z),
    safeConfirmations: confirmationsNeeded(q, SAFE_RISK),
    majority: q >= 0.5,
  });
}

export interface CurvePoint {
  readonly z: number;
  readonly exact: number;
  readonly nakamoto: number;
}

/** Use case: attack probability for z = 0 … 30 under both models. */
export function attackCurve(q: number): Result<readonly CurvePoint[]> {
  const error = validate(q, 0, CURVE_CONFIRMATIONS);
  if (error) return fail(error);
  return ok(
    Array.from({ length: CURVE_CONFIRMATIONS + 1 }, (_, z) => ({
      z,
      exact: exactProbability(q, z),
      nakamoto: nakamotoProbability(q, z),
    })),
  );
}

export interface SafetyRow {
  readonly q: number;
  readonly nakamoto: number;
  readonly exact: number;
}

/** The whitepaper's "P < 0.1%" table, with the exact model alongside. */
export function safetyTable(): readonly SafetyRow[] {
  return WHITEPAPER_SHARES.map((q) => ({
    q,
    nakamoto: confirmationsNeeded(q, SAFE_RISK, nakamotoProbability) ?? Number.NaN,
    exact: confirmationsNeeded(q, SAFE_RISK) ?? Number.NaN,
  }));
}

// ── Animated race ───────────────────────────────────────────────────────────

export interface RaceSession {
  readonly q: number;
  readonly race: RaceState;
  readonly randomState: number;
}

export function startRaceSession(q: number, z: number, seed: number): Result<RaceSession> {
  const error = validate(q, z, MAX_RACE_CONFIRMATIONS);
  if (error) return fail(error);
  return ok({ q, race: startRace(z, z + RACE_GIVE_UP_MARGIN), randomState: seed | 0 });
}

/** Pure: mines the next block; a finished race comes back unchanged. */
export function stepRace(session: RaceSession): RaceSession {
  if (session.race.outcome !== 'running') return session;
  const r = randomStep(session.randomState);
  return {
    ...session,
    race: addBlock(session.race, minerFor(session.q, r.value)),
    randomState: r.state,
  };
}

// ── Monte Carlo ─────────────────────────────────────────────────────────────

export interface SimulationView {
  readonly q: number;
  readonly z: number;
  readonly trials: number;
  readonly wins: number;
  readonly rate: number;
  readonly exact: number;
  /** Binomial standard error of `rate` around the exact value. */
  readonly standardError: number;
}

/** Use case: run many attacks and compare the success rate with the formula. */
export function simulateAttacks(
  q: number,
  z: number,
  trials: number,
  seed = 0,
): Result<SimulationView> {
  const error = validate(q, z, MAX_RACE_CONFIRMATIONS);
  if (error) return fail(error);
  if (!Number.isInteger(trials) || trials < 100 || trials > MAX_SIMULATIONS)
    return fail(`Simulýasiýa sany 100–${MAX_SIMULATIONS} bolmaly.`);
  if (q >= 0.5) {
    // A majority attacker always catches up; skip the (unbounded) walk.
    return ok({ q, z, trials, wins: trials, rate: 1, exact: 1, standardError: 0 });
  }
  const random = createRandom(seed);
  let wins = 0;
  for (let i = 0; i < trials; i++) {
    if (simulateAttack(q, z, z + SIMULATION_GIVE_UP_MARGIN, random)) wins++;
  }
  const exact = exactProbability(q, z);
  return ok({
    q,
    z,
    trials,
    wins,
    rate: wins / trials,
    exact,
    standardError: Math.sqrt((exact * (1 - exact)) / trials),
  });
}
