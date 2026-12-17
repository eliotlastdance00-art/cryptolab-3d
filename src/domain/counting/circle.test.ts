import { chordRegions } from './circle';

const choose = (n: number, k: number): number =>
  k === 0 ? 1 : (choose(n, k - 1) * (n - k + 1)) / k;

describe('chordRegions', () => {
  it('doubles five times and then breaks the pattern: 31, not 32', () => {
    expect([1, 2, 3, 4, 5, 6].map(chordRegions)).toEqual([1, 2, 4, 8, 16, 31]);
  });

  it('agrees with the closed formula C(n,4) + C(n,2) + 1', () => {
    for (let n = 1; n <= 40; n++) expect(chordRegions(n)).toBe(choose(n, 4) + choose(n, 2) + 1);
  });

  it('refuses what is not a number of points', () => {
    expect(() => chordRegions(0)).toThrow('points');
    expect(() => chordRegions(2.5)).toThrow('points');
  });
});
