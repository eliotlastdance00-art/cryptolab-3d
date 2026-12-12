import {
  challengeSize,
  cheaterCrowd,
  CROWD_ROUNDS,
  CROWD_SIZE,
  MAX_CAVE_ROUNDS,
  nonceReuse,
  playCaveRound,
  runSchnorrRound,
  schnorrKeys,
  SCHNORR_GROUP,
  startCave,
  summarizeCave,
  type CaveSession,
} from './exploreZk';

const keysOf = (x: number) => {
  const r = schnorrKeys(x);
  if (!r.ok) throw new Error(r.error);
  return r.value;
};

const playAll = (s: CaveSession) => {
  let cur = s;
  while (!summarizeCave(cur).finished) cur = playCaveRound(cur);
  return cur;
};

describe('cave session', () => {
  it('an honest prover survives every round up to the cap', () => {
    const end = playAll(startCave(true, 3));
    const summary = summarizeCave(end);
    expect(end.rounds).toHaveLength(MAX_CAVE_ROUNDS);
    expect(summary).toMatchObject({ passed: MAX_CAVE_ROUNDS, caught: false, finished: true });
    expect(summary.cheaterChance).toBe(2 ** -MAX_CAVE_ROUNDS);
    expect(end.rounds.some((r) => r.usedDoor)).toBe(true);
    expect(playCaveRound(end)).toBe(end);
  });

  it('a cheater is caught, reproducibly from the seed', () => {
    const a = playAll(startCave(false, 5));
    const b = playAll(startCave(false, 5));
    expect(a.rounds).toEqual(b.rounds);
    expect(summarizeCave(a).caught).toBe(true);
    expect(a.rounds.at(-1)?.passed).toBe(false);
    expect(a.rounds.every((r) => !r.usedDoor)).toBe(true);
  });

  it('starts empty with certainty for a cheater', () => {
    expect(summarizeCave(startCave(false, 0))).toEqual({
      passed: 0,
      caught: false,
      cheaterChance: 1,
      finished: false,
    });
  });
});

describe('cheaterCrowd', () => {
  it('roughly halves the crowd each round, never growing', () => {
    const bins = cheaterCrowd(1);
    expect(bins).toHaveLength(CROWD_ROUNDS);
    expect(bins[0]!.expected).toBe(CROWD_SIZE / 2);
    expect(bins[0]!.observed).toBeGreaterThan(CROWD_SIZE / 2 - 4 * 16);
    expect(bins[0]!.observed).toBeLessThan(CROWD_SIZE / 2 + 4 * 16);
    for (let i = 1; i < bins.length; i++)
      expect(bins[i]!.observed).toBeLessThanOrEqual(bins[i - 1]!.observed);
    expect(cheaterCrowd(1)).toEqual(bins);
  });
});

describe('Schnorr use cases', () => {
  it('validates the secret', () => {
    expect(schnorrKeys(0).ok).toBe(false);
    expect(schnorrKeys(509).ok).toBe(false);
    expect(schnorrKeys(1.5).ok).toBe(false);
    expect(keysOf(123).publicKey).toBeGreaterThan(1n);
  });

  it('an honest prover always verifies, for both challenge spaces', () => {
    const keys = keysOf(321);
    let state = 0;
    for (const space of ['bit', 'full'] as const)
      for (let i = 0; i < 50; i++) {
        const r = runSchnorrRound(keys, true, space, state);
        state = r.randomState;
        expect(r.transcript.verification.valid).toBe(true);
        expect(r.transcript.challenge).toBeLessThan(challengeSize(space));
        expect(r.transcript.guess).toBeUndefined();
      }
  });

  it('a cheater passes exactly when his guess matches the challenge', () => {
    const keys = keysOf(321);
    let state = 7;
    let passed = 0;
    const trials = 400;
    for (let i = 0; i < trials; i++) {
      const { transcript: t, randomState } = runSchnorrRound(keys, false, 'bit', state);
      state = randomState;
      expect(t.verification.valid).toBe(t.guess === t.challenge);
      if (t.verification.valid) passed++;
    }
    expect(passed / trials).toBeGreaterThan(0.4);
    expect(passed / trials).toBeLessThan(0.6);
    expect(challengeSize('full')).toBe(SCHNORR_GROUP.q);
  });

  it('nonce reuse leaks the secret', () => {
    const keys = keysOf(200);
    for (let seed = 0; seed < 20; seed++) {
      const v = nonceReuse(keys, seed);
      expect(v.first.challenge).not.toBe(v.second.challenge);
      expect(v.extracted).toBe(200n);
    }
  });
});
