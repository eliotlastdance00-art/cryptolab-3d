import { modPow } from '../modular';
import { caveRound, cheaterSurvival, roundsForSoundness, type Side } from './cave';
import {
  schnorrCommit,
  extractSecret,
  makeSchnorrGroup,
  schnorrPublicKey,
  schnorrRespond,
  simulateCommitment,
  TOY_SCHNORR,
  schnorrVerify,
} from './schnorr';

const sides: Side[] = ['A', 'B'];
const isPrime = (n: bigint) => {
  for (let d = 2n; d * d <= n; d++) if (n % d === 0n) return false;
  return n > 1n;
};

describe('cave', () => {
  it('an honest prover always passes, using the door only when needed', () => {
    for (const e of sides)
      for (const c of sides) {
        const r = caveRound(true, e, c);
        expect(r.passed).toBe(true);
        expect(r.usedDoor).toBe(e !== c);
      }
  });

  it('a cheater passes only when the challenge matches the branch', () => {
    expect(caveRound(false, 'A', 'A')).toMatchObject({ passed: true, usedDoor: false });
    expect(caveRound(false, 'A', 'B')).toMatchObject({ passed: false, usedDoor: false });
    expect(caveRound(false, 'B', 'A').passed).toBe(false);
  });

  it('soundness error halves every round', () => {
    expect(cheaterSurvival(0)).toBe(1);
    expect(cheaterSurvival(1)).toBe(0.5);
    expect(cheaterSurvival(20)).toBe(1 / 1048576);
    expect(() => cheaterSurvival(-1)).toThrow();
    expect(() => cheaterSurvival(1.5)).toThrow();
  });

  it.each([
    [0.5, 1],
    [0.25, 2],
    [0.01, 7],
    [1e-6, 20],
    [2 ** -40, 40],
  ])('ε = %s needs %s rounds', (eps, n) => {
    expect(roundsForSoundness(eps)).toBe(n);
    expect(cheaterSurvival(n)).toBeLessThanOrEqual(eps);
  });

  it('rejects ε outside (0, 1)', () => {
    expect(() => roundsForSoundness(0)).toThrow();
    expect(() => roundsForSoundness(1)).toThrow();
  });
});

describe('Schnorr identification', () => {
  const G = TOY_SCHNORR;
  const x = 123n;
  const y = schnorrPublicKey(G, x);

  it('uses a safe prime and a generator of the order-q subgroup', () => {
    expect(isPrime(G.p) && isPrime(G.q)).toBe(true);
    expect(G.p).toBe(2n * G.q + 1n);
    expect(modPow(G.g, G.q, G.p)).toBe(1n);
    expect(G.g).not.toBe(1n);
  });

  it('is complete: every honest transcript verifies', () => {
    for (const r of [0n, 1n, 77n, 508n])
      for (const c of [0n, 1n, 250n, 508n]) {
        const t = schnorrCommit(G, r);
        const s = schnorrRespond(G, r, c, x);
        const v = schnorrVerify(G, y, t, c, s);
        expect(v.valid).toBe(true);
        expect(v.left).toBe(v.right);
      }
  });

  it('rejects a wrong response or a wrong public key', () => {
    const t = schnorrCommit(G, 40n);
    const s = schnorrRespond(G, 40n, 9n, x);
    expect(schnorrVerify(G, y, t, 9n, (s + 1n) % G.q).valid).toBe(false);
    expect(schnorrVerify(G, schnorrPublicKey(G, 124n), t, 9n, s).valid).toBe(false);
  });

  it('a simulated transcript verifies without the secret (zero knowledge)', () => {
    for (const [c, s] of [
      [0n, 5n],
      [1n, 300n],
      [508n, 0n],
    ] as const) {
      const t = simulateCommitment(G, y, c, s);
      expect(schnorrVerify(G, y, t, c, s).valid).toBe(true);
    }
  });

  it('a cheater who pre-guessed c fails when the verifier asks something else', () => {
    const t = simulateCommitment(G, y, 1n, 42n);
    expect(schnorrVerify(G, y, t, 1n, 42n).valid).toBe(true);
    expect(schnorrVerify(G, y, t, 0n, 42n).valid).toBe(false);
  });

  it('special soundness: two answers to one commitment reveal the secret', () => {
    const r = 99n;
    const a = { challenge: 7n, response: schnorrRespond(G, r, 7n, x) };
    const b = { challenge: 300n, response: schnorrRespond(G, r, 300n, x) };
    expect(extractSecret(G, a, b)).toBe(x);
    expect(extractSecret(G, b, a)).toBe(x);
    expect(() => extractSecret(G, a, a)).toThrow();
  });

  it('validates groups and ranges', () => {
    expect(() => makeSchnorrGroup(1019n, 7n, 4n)).toThrow(/bölüjisi/);
    expect(() => makeSchnorrGroup(1019n, 509n, 1n)).toThrow();
    expect(() => makeSchnorrGroup(1019n, 509n, 2n)).toThrow(/tertibi/);
    expect(() => makeSchnorrGroup(3n, 2n, 2n)).toThrow();
    expect(() => schnorrPublicKey(G, 0n)).toThrow();
    expect(() => schnorrPublicKey(G, G.q)).toThrow();
    expect(() => schnorrCommit(G, -1n)).toThrow();
    expect(() => schnorrRespond(G, 1n, G.q, x)).toThrow();
    expect(() => simulateCommitment(G, y, 1n, G.q)).toThrow();
    expect(() => simulateCommitment(G, 0n, 1n, 1n)).toThrow();
  });
});
