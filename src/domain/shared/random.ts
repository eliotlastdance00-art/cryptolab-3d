/**
 * Deterministic PRNG (mulberry32) as a pure step function, so use cases stay
 * reproducible: the same seed always replays the same race.
 */
export interface RandomStep {
  /** Uniform in [0, 1). */
  readonly value: number;
  readonly state: number;
}

export function randomStep(state: number): RandomStep {
  const next = (state + 0x6d2b79f5) | 0;
  let t = next;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return { value: ((t ^ (t >>> 14)) >>> 0) / 4294967296, state: next };
}

/** Stateful convenience wrapper for tight simulation loops. */
export function createRandom(seed: number): () => number {
  let state = seed | 0;
  return () => {
    const r = randomStep(state);
    state = r.state;
    return r.value;
  };
}
