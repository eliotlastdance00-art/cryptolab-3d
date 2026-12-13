import { invariant } from '../shared/DomainError';

/**
 * Bitcoin's compact "nBits" target: 1 exponent byte, 3 mantissa bytes.
 * target = mantissa · 256^(exponent − 3). A block is valid when its hash,
 * read as a 256-bit big-endian number, is ≤ target. Counting leading zeros
 * is only an approximation of this rule.
 */
export function targetFromCompact(bits: number): bigint {
  invariant(Number.isInteger(bits) && bits >= 0 && bits <= 0xffffffff, 'nBits 32 bitli bolmaly');
  invariant((bits & 0x00800000) === 0, 'nBits otrisatel bolup bilmez');
  const exponent = bits >>> 24;
  const mantissa = BigInt(bits & 0x007fffff);
  return exponent <= 3
    ? mantissa >> BigInt(8 * (3 - exponent))
    : mantissa << BigInt(8 * (exponent - 3));
}

/** The target as the 64-digit hex a block explorer shows. */
export const targetHex = (target: bigint): string => target.toString(16).padStart(64, '0');

/** hash ≤ target, with the hash as displayed (big-endian hex). */
export function meetsTarget(hashHex: string, target: bigint): boolean {
  invariant(/^[0-9a-f]{64}$/i.test(hashHex), 'hash 64 sany hex belgi bolmaly');
  return BigInt(`0x${hashHex}`) <= target;
}
