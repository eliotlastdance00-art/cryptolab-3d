import { BLOCK_HEADER_FIELDS, parseBlockHeader } from './blockHeader';
import { bytesFromHex, decodeFields, readUintLE, readVarInt } from './fields';

const GENESIS =
  '0100000000000000000000000000000000000000000000000000000000000000000000003ba3edfd7a7b12b27ac72c3e67768f617fc81bc3888a51323a9fb8aa4b1e5e4a29ab5f49ffff001d1dac2b7c';

describe('byte helpers', () => {
  it('parses hex, tolerating whitespace and case', () => {
    expect(bytesFromHex('0A ff')).toEqual(Uint8Array.of(10, 255));
    expect(() => bytesFromHex('abc')).toThrow();
    expect(() => bytesFromHex('zz')).toThrow();
  });

  it('reads little-endian integers', () => {
    expect(readUintLE(bytesFromHex('29ab5f49'))).toBe(1231006505n);
    expect(readUintLE(new Uint8Array())).toBe(0n);
  });

  it('reads CompactSize varints of every width', () => {
    expect(readVarInt(bytesFromHex('fc'))).toEqual({ value: 252n, size: 1 });
    expect(readVarInt(bytesFromHex('fdfd00'))).toEqual({ value: 253n, size: 3 });
    expect(readVarInt(bytesFromHex('fe00000100'))).toEqual({ value: 65536n, size: 5 });
    expect(readVarInt(bytesFromHex('ff0000000001000000'))).toEqual({ value: 2n ** 32n, size: 9 });
    expect(readVarInt(bytesFromHex('00fd0102'), 1)).toEqual({ value: 0x0201n, size: 3 });
    expect(() => readVarInt(bytesFromHex('fd01'))).toThrow();
    expect(() => readVarInt(new Uint8Array())).toThrow();
  });

  it('decodes varint and opaque fields, and rejects fields out of range', () => {
    const bytes = bytesFromHex('02abcd');
    const [len, data] = decodeFields(bytes, [
      { key: 'len', start: 0, end: 1, encoding: 'varint' },
      { key: 'data', start: 1, end: 3, encoding: 'bytes' },
    ]);
    expect(len?.value).toBe(2n);
    expect(data).toMatchObject({ hex: 'abcd', displayHex: 'abcd' });
    expect(data?.value).toBeUndefined();
    expect(() =>
      decodeFields(bytes, [{ key: 'x', start: 2, end: 9, encoding: 'bytes' }]),
    ).toThrow();
  });
});

describe('block header field map', () => {
  it('tiles all 80 bytes without gaps', () => {
    BLOCK_HEADER_FIELDS.forEach((f, i) =>
      expect(f.start).toBe(i === 0 ? 0 : BLOCK_HEADER_FIELDS[i - 1]!.end),
    );
    expect(BLOCK_HEADER_FIELDS.at(-1)!.end).toBe(80);
  });

  it('decodes the genesis header (issue #35 vectors)', () => {
    const h = parseBlockHeader(bytesFromHex(GENESIS));
    const f = Object.fromEntries(h.fields.map((x) => [x.key, x]));
    expect(f.version).toMatchObject({ hex: '01000000', value: 1n });
    expect(f.merkleRoot!.hex).toBe(
      '3ba3edfd7a7b12b27ac72c3e67768f617fc81bc3888a51323a9fb8aa4b1e5e4a',
    );
    expect(f.merkleRoot!.displayHex).toBe(
      '4a5e1e4baab89f3a32518a88c31bc87f618f76673e2cc77ab2127b7afdeda33b',
    );
    expect(f.time).toMatchObject({ hex: '29ab5f49', value: 1231006505n });
    expect(f.bits).toMatchObject({ hex: 'ffff001d', value: 0x1d00ffffn });
    expect(f.nonce).toMatchObject({ hex: '1dac2b7c', value: 2083236893n });
    expect(h.hash).toBe('000000000019d6689c085ae165831e934ff763ae46a2a6c172b3f1b60a8ce26f');
  });

  it('rejects headers that are not 80 bytes', () => {
    expect(() => parseBlockHeader(new Uint8Array(79))).toThrow();
  });
});
