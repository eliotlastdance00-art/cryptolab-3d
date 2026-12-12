import { createHash, randomBytes } from 'node:crypto';
import { hammingDistance, toBits, toHex } from './bits';
import { messageSchedule, pad, ROUNDS, sha256, sha256Trace, stateToBytes } from './sha256';

const utf8 = (s: string) => new TextEncoder().encode(s);
const hex = (s: string) => toHex(sha256(utf8(s)));

describe('sha256: NIST FIPS 180-4 test vectors', () => {
  it.each([
    ['', 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'],
    ['abc', 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'],
    [
      'abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq',
      '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1',
    ],
  ])('sha256(%j)', (msg, expected) => expect(hex(msg)).toBe(expected));

  it('hashes one million "a"', () => {
    expect(toHex(sha256(new Uint8Array(1_000_000).fill(0x61)))).toBe(
      'cdc76e5c9914fb9281a1c7e284d73e67f1809a48a497200e046d39ccc7112cd0',
    );
  });

  it('matches node:crypto for random inputs around block boundaries', () => {
    for (const len of [1, 54, 55, 56, 57, 63, 64, 65, 119, 120, 200, 1000]) {
      const msg = randomBytes(len);
      expect(toHex(sha256(msg))).toBe(createHash('sha256').update(msg).digest('hex'));
    }
  });
});

describe('pad', () => {
  it('appends 0x80, zeros and the 64-bit length', () => {
    const p = pad(utf8('abc'));
    expect(p).toHaveLength(64);
    expect(p[3]).toBe(0x80);
    expect(p[63]).toBe(24);
  });

  it('spills into a second block when the length does not fit', () => {
    expect(pad(new Uint8Array(55))).toHaveLength(64);
    expect(pad(new Uint8Array(56))).toHaveLength(128);
  });
});

describe('sha256Trace', () => {
  it('records the chaining value plus one state per round', () => {
    const { blocks } = sha256Trace(utf8('abc'));
    expect(blocks).toHaveLength(1);
    expect(blocks[0]?.states).toHaveLength(ROUNDS + 1);
    // FIPS 180-4 example: a after round 1 for "abc"
    expect(blocks[0]?.states[1]?.[0]).toBe(0x5d6aebcd);
  });

  it('final block output is the digest', () => {
    const trace = sha256Trace(utf8('hello world'));
    expect(toHex(stateToBytes(trace.blocks.at(-1)!.output))).toBe(toHex(trace.digest));
  });

  it('first 16 schedule words are the block itself', () => {
    const w = messageSchedule(pad(utf8('abc')));
    expect(w[0]).toBe(0x61626380);
    expect(w[15]).toBe(24);
  });
});

describe('bits helpers', () => {
  it('toBits is MSB first', () => {
    expect(toBits(new Uint8Array([0b10100000]))).toEqual([1, 0, 1, 0, 0, 0, 0, 0]);
  });

  it('hammingDistance counts differing bits', () => {
    expect(hammingDistance(new Uint8Array([0xff, 0]), new Uint8Array([0x0f, 1]))).toBe(5);
    expect(() => hammingDistance(new Uint8Array(1), new Uint8Array(2))).toThrow(RangeError);
  });

  it('shows the avalanche effect: one changed character flips about half the bits', () => {
    const d = hammingDistance(sha256(utf8('blokçeýn')), sha256(utf8('blokçeým')));
    expect(d).toBeGreaterThan(90);
    expect(d).toBeLessThan(166);
  });
});
