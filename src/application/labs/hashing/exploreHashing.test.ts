import type { HashVerifier } from '../../ports/HashVerifier';
import {
  exploreAvalanche,
  MAX_MESSAGE_LENGTH,
  ROUNDS,
  tweakOneCharacter,
  verifyAgainstPlatform,
} from './exploreHashing';

const value = <T>(r: { ok: boolean; value?: T; error?: string }): T => {
  if (!r.ok) throw new Error(r.error);
  return r.value as T;
};

describe('exploreAvalanche', () => {
  it('returns identical digests and zero distance for equal messages', () => {
    const v = value(exploreAvalanche('abc', 'abc'));
    expect(v.digestA).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    expect(v.distance).toBe(0);
    expect(v.rounds.every((r) => r.distance === 0)).toBe(true);
  });

  it('shows diffusion: identical start, about half the bits differ after all rounds', () => {
    const v = value(exploreAvalanche('Salam dunya', 'Salam dunyb'));
    expect(v.rounds).toHaveLength(ROUNDS + 1);
    expect(v.rounds[0]?.distance).toBe(0); // same chaining value
    expect(v.rounds[ROUNDS]!.distance).toBeGreaterThan(90);
    expect(v.percent).toBeGreaterThan(35);
    expect(v.percent).toBeLessThan(65);
    expect(v.digestBitsA).toHaveLength(256);
    expect(v.comparableRounds).toBe(true);
  });

  it('flags messages with a different number of blocks', () => {
    const v = value(exploreAvalanche('a', 'a'.repeat(60)));
    expect([v.blocksA, v.blocksB]).toEqual([1, 2]);
    expect(v.comparableRounds).toBe(false);
  });

  it('exposes a step-through walkthrough of A aligned with the rounds', () => {
    const v = value(exploreAvalanche('abc', 'abd'));
    expect(v.walkthroughA).toHaveLength(v.rounds.length + 1);
    expect(v.walkthroughA[0]!.labelKey).toBe('sha256.init');
    expect(v.walkthroughA[ROUNDS + 1]!.labelKey).toBe('sha256.feedForward');
    expect(v.blockWordsA[0]).toBe('61626380');
    expect(v.blockWordsA[15]).toBe('00000018');
    expect(value(exploreAvalanche('a'.repeat(60), 'b')).blockOffsetA).toBe(64);
  });

  it('rejects overly long messages', () => {
    const r = exploreAvalanche('x'.repeat(MAX_MESSAGE_LENGTH + 1), '');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain('Habar A');
  });
});

describe('tweakOneCharacter', () => {
  it.each([
    ['abc', 'abd'],
    ['xyz', 'xya'],
    ['', 'a'],
    ['salam!', 'salam"'],
    ['ýaşyl', 'ýaşym'],
  ])('%j → %j', (input, expected) => expect(tweakOneCharacter(input)).toBe(expected));
});

describe('verifyAgainstPlatform', () => {
  const abc = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';
  const fixed = (hex: string): HashVerifier => ({
    sha256: async () => Uint8Array.from(hex.match(/../g)!.map((h) => parseInt(h, 16))),
  });

  it('reports a match', async () => {
    await expect(verifyAgainstPlatform(fixed(abc), 'abc', abc)).resolves.toBe('match');
  });

  it('reports a mismatch', async () => {
    await expect(verifyAgainstPlatform(fixed('00'.repeat(32)), 'abc', abc)).resolves.toBe(
      'mismatch',
    );
  });

  it('reports unavailable when the verifier fails', async () => {
    const broken: HashVerifier = { sha256: () => Promise.reject(new Error('no crypto')) };
    await expect(verifyAgainstPlatform(broken, 'abc', abc)).resolves.toBe('unavailable');
  });
});
