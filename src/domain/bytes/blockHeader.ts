import { toHex } from '../hashing/bits';
import { sha256 } from '../hashing/sha256';
import { invariant } from '../shared/DomainError';
import { decodeFields, type ByteField, type DecodedField } from './fields';

export const HEADER_BYTES = 80;

/** The six fields of the 80-byte Bitcoin block header, in wire order. */
export const BLOCK_HEADER_FIELDS: readonly ByteField[] = [
  { key: 'version', start: 0, end: 4, encoding: 'uint-le' },
  { key: 'prevBlock', start: 4, end: 36, encoding: 'hash' },
  { key: 'merkleRoot', start: 36, end: 68, encoding: 'hash' },
  { key: 'time', start: 68, end: 72, encoding: 'uint-le' },
  { key: 'bits', start: 72, end: 76, encoding: 'compact-le' },
  { key: 'nonce', start: 76, end: 80, encoding: 'uint-le' },
];

export interface BlockHeader {
  readonly fields: readonly DecodedField[];
  /** SHA-256d of the header, in display (reversed) order. */
  readonly hash: string;
}

export function parseBlockHeader(bytes: Uint8Array): BlockHeader {
  invariant(bytes.length === HEADER_BYTES, `blok sözbaşysy ${HEADER_BYTES} baýt bolmaly`);
  const digest = sha256(sha256(bytes));
  return { fields: decodeFields(bytes, BLOCK_HEADER_FIELDS), hash: toHex(digest.reverse()) };
}
