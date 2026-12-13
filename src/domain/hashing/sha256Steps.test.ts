import { sha256 } from './sha256';
import { sha256Steps } from './sha256Steps';
import { toHex } from './bits';

const ascii = (s: string) => new TextEncoder().encode(s);
const hex = (s: string) => Uint8Array.from(s.match(/../g) ?? [], (b) => parseInt(b, 16));

describe('sha256Steps', () => {
  const abc = sha256Steps(ascii('abc'));

  it('emits init + 64 rounds + feed-forward per block, then the digest', () => {
    expect(abc.trace).toHaveLength(1 + 64 + 1 + 1);
    expect(abc.trace.map((s) => s.labelKey).slice(0, 2)).toEqual(['sha256.init', 'sha256.round']);
    expect(new Set(abc.trace.map((s) => s.id)).size).toBe(abc.trace.length);
  });

  it('ends at SHA-256("abc")', () => {
    const expected = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';
    expect(toHex(abc.result)).toBe(expected);
    expect(abc.trace.at(-1)?.state.digest).toBe(expected);
    const ff = abc.trace.at(-2)!.state;
    const words = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => Number(ff[`H${i}`]));
    expect(words.map((w) => w.toString(16).padStart(8, '0')).join('')).toBe(expected);
  });

  it('records the FIPS 180-4 round-0 state and constants for "abc"', () => {
    const r0 = abc.trace[1]!.state;
    expect(r0).toMatchObject({ t: 0, W: 0x61626380, K: 0x428a2f98, a: 0x5d6aebcd, e: 0xfa2a4622 });
    expect(abc.trace[1]!.highlight).toEqual([{ start: 0, end: 4 }]);
  });

  it('highlights the schedule words an expanded W[t] comes from', () => {
    expect(abc.trace[1 + 16]!.highlight).toEqual([
      { start: 0, end: 4 },
      { start: 4, end: 8 },
      { start: 36, end: 40 },
      { start: 56, end: 60 },
    ]);
    expect(abc.trace[1 + 40]!.highlight).toEqual([]);
  });

  it('walks both blocks of the genesis header to its first hash', () => {
    const header = hex(
      '0100000000000000000000000000000000000000000000000000000000000000000000003ba3edfd7a7b12b27ac72c3e67768f617fc81bc3888a51323a9fb8aa4b1e5e4a29ab5f49ffff001d1dac2b7c',
    );
    const g = sha256Steps(header);
    expect(g.padded).toHaveLength(128);
    expect(g.trace).toHaveLength(2 * 66 + 1);
    expect(g.trace[66]!.highlight).toEqual([{ start: 64, end: 128 }]);
    expect(toHex(g.result)).toBe(
      'af42031e805ff493a07341e2f74ff58149d22ab9ba19f61343e2c86c71c5d66d',
    );
    expect(g.result).toEqual(sha256(header));
  });
});
