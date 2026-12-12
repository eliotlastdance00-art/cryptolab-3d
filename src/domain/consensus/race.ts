import { invariant } from '../shared/DomainError';

/**
 * A double-spend race as a random walk. Each new block goes to the attacker with
 * probability q, otherwise to the honest network. The merchant ships after z
 * honest confirmations; the attacker wins once his secret chain is at least as
 * long as the honest one from that point on, and gives up when he falls
 * `giveUpDeficit` blocks behind.
 */
export type Miner = 'honest' | 'attacker';
export type RaceOutcome = 'running' | 'attacker-wins' | 'honest-wins';

export interface RaceState {
  readonly z: number;
  readonly giveUpDeficit: number;
  readonly honest: number;
  readonly attacker: number;
  /** Every block in the order it was found. */
  readonly blocks: readonly Miner[];
  readonly outcome: RaceOutcome;
}

function judge(z: number, giveUp: number, honest: number, attacker: number): RaceOutcome {
  if (honest < z) return 'running';
  if (attacker >= honest) return 'attacker-wins';
  return honest - attacker >= giveUp ? 'honest-wins' : 'running';
}

export function startRace(z: number, giveUpDeficit: number): RaceState {
  invariant(Number.isInteger(z) && z >= 0, `z otrisatel däl bitin san bolmaly: ${z}`);
  invariant(
    Number.isInteger(giveUpDeficit) && giveUpDeficit > z,
    `Taşlamak çägi z-den uly bolmaly: ${giveUpDeficit}`,
  );
  return {
    z,
    giveUpDeficit,
    honest: 0,
    attacker: 0,
    blocks: [],
    outcome: judge(z, giveUpDeficit, 0, 0),
  };
}

/** Appends one block; a finished race is returned unchanged. */
export function addBlock(race: RaceState, miner: Miner): RaceState {
  if (race.outcome !== 'running') return race;
  const honest = race.honest + (miner === 'honest' ? 1 : 0);
  const attacker = race.attacker + (miner === 'attacker' ? 1 : 0);
  return {
    ...race,
    honest,
    attacker,
    blocks: [...race.blocks, miner],
    outcome: judge(race.z, race.giveUpDeficit, honest, attacker),
  };
}

export function minerFor(q: number, uniform: number): Miner {
  return uniform < q ? 'attacker' : 'honest';
}

/** Fast path for Monte Carlo: runs one race to the end without keeping history. */
export function simulateAttack(
  q: number,
  z: number,
  giveUpDeficit: number,
  random: () => number,
): boolean {
  invariant(giveUpDeficit > z, `Taşlamak çägi z-den uly bolmaly: ${giveUpDeficit}`);
  let honest = 0;
  let attacker = 0;
  for (;;) {
    const outcome = judge(z, giveUpDeficit, honest, attacker);
    if (outcome !== 'running') return outcome === 'attacker-wins';
    if (random() < q) attacker++;
    else honest++;
  }
}
