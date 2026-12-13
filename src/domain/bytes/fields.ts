import { toHex } from '../hashing/bits';
import { invariant } from '../shared/DomainError';

/**
 * How a run of raw bytes is read.
 *  - uint-le: unsigned little-endian integer (version, time, nonce, amounts)
 *  - compact-le: nBits, a little-endian 32-bit compact target
 *  - hash: 32 bytes stored in "internal" order; explorers display them reversed
 *  - varint: Bitcoin CompactSize length prefix
 *  - bytes: opaque data (scripts, signatures), shown as is
 */
export type FieldEncoding = 'uint-le' | 'compact-le' | 'hash' | 'varint' | 'bytes';

export interface ByteField {
  /** Stable key; the UI turns it into words. */
  readonly key: string;
  readonly start: number;
  /** Exclusive. */
  readonly end: number;
  readonly encoding: FieldEncoding;
}

export interface DecodedField extends ByteField {
  /** Bytes as stored (internal order). */
  readonly hex: string;
  /** As a block explorer shows it: reversed for hashes, otherwise unchanged. */
  readonly displayHex: string;
  /** Numeric meaning, when the field has one. */
  readonly value?: bigint;
}

export function bytesFromHex(hex: string): Uint8Array {
  const clean = hex.replace(/\s+/g, '');
  invariant(
    /^([0-9a-fA-F]{2})*$/.test(clean),
    'hex jübüt sanly 0–9/a–f belgilerden ybarat bolmaly',
  );
  return Uint8Array.from(clean.match(/../g) ?? [], (b) => parseInt(b, 16));
}

/** Unsigned integer from little-endian bytes. */
export function readUintLE(bytes: Uint8Array): bigint {
  let n = 0n;
  for (let i = bytes.length - 1; i >= 0; i--) n = (n << 8n) | BigInt(bytes[i] ?? 0);
  return n;
}

export interface VarInt {
  readonly value: bigint;
  /** Bytes consumed: 1, 3, 5 or 9. */
  readonly size: number;
}

/** Bitcoin CompactSize: < 0xfd is the value; 0xfd/0xfe/0xff prefix a 2/4/8-byte LE integer. */
export function readVarInt(bytes: Uint8Array, offset = 0): VarInt {
  const first = bytes[offset];
  invariant(first !== undefined, 'varint üçin baýt ýok');
  const width = first === 0xfd ? 2 : first === 0xfe ? 4 : first === 0xff ? 8 : 0;
  if (width === 0) return { value: BigInt(first), size: 1 };
  invariant(offset + 1 + width <= bytes.length, 'varint gysga');
  return { value: readUintLE(bytes.subarray(offset + 1, offset + 1 + width)), size: 1 + width };
}

/** Reads every field of a map; the map must tile the bytes it covers. */
export function decodeFields(bytes: Uint8Array, fields: readonly ByteField[]): DecodedField[] {
  return fields.map((f) => {
    invariant(
      f.start >= 0 && f.end <= bytes.length && f.start < f.end,
      `meýdan ${f.key} çäkden çykýar`,
    );
    const raw = bytes.subarray(f.start, f.end);
    const hex = toHex(raw);
    switch (f.encoding) {
      case 'hash':
        return { ...f, hex, displayHex: toHex(raw.slice().reverse()) };
      case 'uint-le':
      case 'compact-le':
        return { ...f, hex, displayHex: hex, value: readUintLE(raw) };
      case 'varint':
        return { ...f, hex, displayHex: hex, value: readVarInt(raw).value };
      case 'bytes':
        return { ...f, hex, displayHex: hex };
    }
  });
}
