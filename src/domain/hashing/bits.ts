/** Bytes as a list of bits, most significant bit of each byte first. */
export function toBits(bytes: Uint8Array): (0 | 1)[] {
  const bits: (0 | 1)[] = [];
  for (const byte of bytes) for (let i = 7; i >= 0; i--) bits.push(((byte >> i) & 1) as 0 | 1);
  return bits;
}

export function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function popcount8(x: number): number {
  let n = 0;
  for (let v = x; v; v &= v - 1) n++;
  return n;
}

/** Number of differing bits between two equally long byte arrays. */
export function hammingDistance(a: Uint8Array, b: Uint8Array): number {
  if (a.length !== b.length) throw new RangeError('inputs must have the same length');
  let d = 0;
  for (let i = 0; i < a.length; i++) d += popcount8((a[i] ?? 0) ^ (b[i] ?? 0));
  return d;
}
