import { createHash } from 'node:crypto';
import { toHex } from '../hashing/bits';
import { DomainError } from '../shared/DomainError';
import {
  expectedAttempts,
  geometricPmf,
  hashFraction,
  hashWithNonce,
  leadingZeroBits,
  meetsDifficulty,
  mine,
  nonceBytes,
  successWithin,
} from './pow';

const header = new TextEncoder().encode('blok #1 | öňki: 0000 | Aýna → Merdan: 5 BTC');

describe('leadingZeroBits', () => {
  it.each([
    [[0xff], 0],
    [[0x7f], 1],
    [[0x01], 7],
    [[0x00, 0x80], 8],
    [[0x00, 0x00, 0x0f], 20],
    [[0x00, 0x00], 16],
  ])('%j → %i', (bytes, bits) => expect(leadingZeroBits(Uint8Array.from(bytes))).toBe(bits));

  it('meetsDifficulty compares against the bit count', () => {
    expect(meetsDifficulty(Uint8Array.from([0x00, 0x1f]), 11)).toBe(true);
    expect(meetsDifficulty(Uint8Array.from([0x00, 0x1f]), 12)).toBe(false);
  });
});

describe('nonce encoding and hashing', () => {
  it('encodes the nonce as 8 big-endian bytes, beyond 32 bits too', () => {
    expect(toHex(nonceBytes(1))).toBe('0000000000000001');
    expect(toHex(nonceBytes(2 ** 32 + 5))).toBe('0000000100000005');
    expect(() => nonceBytes(-1)).toThrow(DomainError);
    expect(() => nonceBytes(1.5)).toThrow(DomainError);
  });

  it('hashes header ‖ nonce, matching node:crypto', () => {
    const expected = createHash('sha256').update(header).update(nonceBytes(42)).digest('hex');
    expect(toHex(hashWithNonce(header, 42))).toBe(expected);
  });
});

describe('mine', () => {
  it('finds a nonce whose hash has the required zero bits', () => {
    const r = mine(header, 12, 0, 1_000_000);
    expect(r.found).toBeDefined();
    expect(leadingZeroBits(r.found!.hash)).toBeGreaterThanOrEqual(12);
    expect(toHex(hashWithNonce(header, r.found!.nonce))).toBe(toHex(r.found!.hash));
    expect(r.attempts).toBe(r.found!.nonce + 1);
  });

  it('is resumable: chunked mining finds the same nonce', () => {
    const whole = mine(header, 10, 0, 1_000_000);
    let start = 0;
    let found: number | undefined;
    while (found === undefined) {
      const chunk = mine(header, 10, start, 97);
      found = chunk.found?.nonce;
      start = chunk.nextNonce;
    }
    expect(found).toBe(whole.found!.nonce);
  });

  it('reports the best hash so far when the budget runs out', () => {
    const r = mine(header, 32, 0, 500);
    expect(r.found).toBeUndefined();
    expect(r.attempts).toBe(500);
    expect(r.nextNonce).toBe(500);
    expect(r.best.zeroBits).toBe(leadingZeroBits(r.best.hash));
    expect(r.best.zeroBits).toBeGreaterThanOrEqual(4); // 500 tries almost surely beat 4 bits
  });

  it('keeps samples only when asked', () => {
    expect(mine(header, 32, 0, 50).samples).toBeUndefined();
    expect(mine(header, 32, 0, 50, 20).samples).toHaveLength(20);
    expect(mine(header, 0, 0, 50, 5).samples).toHaveLength(1);
  });

  it('difficulty 0 accepts the first nonce', () => {
    expect(mine(header, 0, 7, 10).found?.nonce).toBe(7);
  });

  it('validates its arguments', () => {
    expect(() => mine(header, 33, 0, 1)).toThrow(DomainError);
    expect(() => mine(header, 4, 0, 0)).toThrow(DomainError);
  });
});

describe('probability', () => {
  it('expected attempts double with each bit', () => {
    expect(expectedAttempts(0)).toBe(1);
    expect(expectedAttempts(10)).toBe(1024);
  });

  it('the geometric pmf sums to ~1 and has mean 2^bits', () => {
    const bits = 4;
    let total = 0;
    let mean = 0;
    for (let k = 1; k < 2000; k++) {
      total += geometricPmf(bits, k);
      mean += k * geometricPmf(bits, k);
    }
    expect(total).toBeCloseTo(1, 6);
    expect(mean).toBeCloseTo(16, 3);
    expect(geometricPmf(bits, 0)).toBe(0);
  });

  it('success within the expected number of attempts is about 63%', () => {
    expect(successWithin(20, 2 ** 20)).toBeCloseTo(1 - 1 / Math.E, 3);
    expect(successWithin(5, 0)).toBe(0);
  });

  it('empirical mean over many mining runs is close to 2^bits', () => {
    const bits = 6;
    const runs = 400;
    let total = 0;
    for (let i = 0; i < runs; i++) {
      const h = new TextEncoder().encode(`run ${i}`);
      total += mine(h, bits, 0, 100_000).attempts;
    }
    const mean = total / runs;
    expect(mean).toBeGreaterThan(64 * 0.8);
    expect(mean).toBeLessThan(64 * 1.2);
  });

  it('hashFraction maps a hash into [0, 1)', () => {
    expect(hashFraction(new Uint8Array(32))).toBe(0);
    expect(hashFraction(new Uint8Array(32).fill(0xff))).toBeLessThan(1);
    expect(hashFraction(Uint8Array.from([0x80, 0, 0, 0, 0, 0]))).toBe(0.5);
  });
});
