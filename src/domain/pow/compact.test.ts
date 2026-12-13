import { meetsTarget, targetFromCompact, targetHex } from './compact';

describe('compact nBits target', () => {
  it('decodes the genesis difficulty-1 target 0x1d00ffff', () => {
    expect(targetHex(targetFromCompact(0x1d00ffff))).toBe(`00000000ffff${'0'.repeat(52)}`);
  });

  it('decodes 0x17021709 (block 979845)', () => {
    expect(targetHex(targetFromCompact(0x17021709))).toBe(
      `${'0'.repeat(19)}21709${'0'.repeat(40)}`,
    );
  });

  it('handles small exponents by shifting right', () => {
    expect(targetFromCompact(0x03123456)).toBe(0x123456n);
    expect(targetFromCompact(0x02123456)).toBe(0x1234n);
  });

  it('compares a hash with the target, not leading zeros', () => {
    const target = targetFromCompact(0x17021709);
    const block = '00000000000000000001a4f75ca6f7f2dec27ba6c7da25acdad716086d86f128';
    expect(meetsTarget(block, target)).toBe(true);
    // Same 19 leading zeros, but 0x218… > 0x217…
    expect(meetsTarget(`${'0'.repeat(19)}218${'a'.repeat(42)}`, target)).toBe(false);
  });

  it('rejects malformed inputs', () => {
    expect(() => targetFromCompact(0x1d80ffff)).toThrow();
    expect(() => targetFromCompact(-1)).toThrow();
    expect(() => meetsTarget('zz', 1n)).toThrow();
  });
});
