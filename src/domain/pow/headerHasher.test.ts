import { bytesFromHex } from '../bytes';
import { toHex } from '../hashing/bits';
import { sha256 } from '../hashing/sha256';
import { targetFromCompact } from './compact';
import {
  createHeaderHasher,
  digestMeetsTarget,
  displayZeroBits,
  mineRange,
  targetBytes,
} from './headerHasher';

const GENESIS = bytesFromHex(
  '0100000000000000000000000000000000000000000000000000000000000000000000003ba3edfd7a7b12b27ac72c3e67768f617fc81bc3888a51323a9fb8aa4b1e5e4a29ab5f49ffff001d1dac2b7c',
);
const GENESIS_NONCE = 2083236893;
const GENESIS_HASH = '000000000019d6689c085ae165831e934ff763ae46a2a6c172b3f1b60a8ce26f';
const target = targetBytes(targetFromCompact(0x1d00ffff));

const withNonce = (nonce: number) => {
  const h = GENESIS.slice();
  new DataView(h.buffer).setUint32(76, nonce, true);
  return h;
};
const display = (d: Uint8Array) => toHex(d.slice().reverse());

describe('createHeaderHasher (midstate SHA-256d)', () => {
  const hasher = createHeaderHasher(GENESIS);
  const out = new Uint8Array(32);

  it('reproduces the genesis block hash', () => {
    hasher.hash(GENESIS_NONCE, out);
    expect(display(out)).toBe(GENESIS_HASH);
  });

  it('agrees with the reference SHA-256 for other nonces', () => {
    for (const nonce of [0, 1, 255, 65_536, 0xffffffff, 123_456_789]) {
      hasher.hash(nonce, out);
      expect(toHex(out)).toBe(toHex(sha256(sha256(withNonce(nonce)))));
    }
  });

  it('rejects a header of the wrong size', () => {
    expect(() => createHeaderHasher(new Uint8Array(79))).toThrow();
  });
});

describe('target checks', () => {
  it('passes the genesis hash and fails its neighbour', () => {
    const hasher = createHeaderHasher(GENESIS);
    const out = new Uint8Array(32);
    hasher.hash(GENESIS_NONCE, out);
    expect(digestMeetsTarget(out, target)).toBe(true);
    expect(displayZeroBits(out)).toBe(43);
    hasher.hash(GENESIS_NONCE - 1, out);
    expect(digestMeetsTarget(out, target)).toBe(false);
  });

  it('accepts a digest equal to the target and counts an all-zero digest', () => {
    const equal = targetBytes(0x1234n).reverse();
    expect(digestMeetsTarget(equal, targetBytes(0x1234n))).toBe(true);
    expect(displayZeroBits(new Uint8Array(32))).toBe(256);
  });
});

describe('mineRange', () => {
  const hasher = createHeaderHasher(GENESIS);

  it('finds Satoshi’s nonce when the range contains it', () => {
    const r = mineRange(hasher, target, GENESIS_NONCE - 500, 1000, 100);
    expect(r.found?.nonce).toBe(GENESIS_NONCE);
    expect(display(r.found!.digest)).toBe(GENESIS_HASH);
    expect(r.tried).toBe(501);
    expect(r.best.nonce).toBe(GENESIS_NONCE);
    expect(r.samples).toHaveLength(6);
  });

  it('reports the best hash when nothing is found', () => {
    const r = mineRange(hasher, target, 0, 300);
    expect(r.found).toBeUndefined();
    expect(r.tried).toBe(300);
    expect(r.best.zeroBits).toBeGreaterThanOrEqual(0);
    expect(r.samples).toEqual([]);
  });

  it('refuses ranges outside 32 bits', () => {
    expect(() => mineRange(hasher, target, 2 ** 32 - 1, 2)).toThrow();
    expect(() => mineRange(hasher, target, -1, 1)).toThrow();
  });
});
