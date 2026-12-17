import { collatzPath } from './collatz';

describe('collatzPath', () => {
  it('walks down to 1', () => {
    expect(collatzPath(1n)).toEqual([1n]);
    expect(collatzPath(6n)).toEqual([6n, 3n, 10n, 5n, 16n, 8n, 4n, 2n, 1n]);
  });

  it('27 takes 111 steps and climbs to 9232', () => {
    const path = collatzPath(27n);
    expect(path).toHaveLength(112);
    expect(path.reduce((a, b) => (a > b ? a : b))).toBe(9232n);
  });

  it('does not start below 1', () => {
    expect(() => collatzPath(0n)).toThrow('≥ 1');
  });
});
