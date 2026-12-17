import { chordRegions, MAX_DRAWN_POINTS, spreadPoints } from './circle';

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

describe('spreadPoints', () => {
  it('draws exactly the regions that are counted: no three chords share a point', () => {
    for (let n = 1; n <= MAX_DRAWN_POINTS; n++) {
      const p = spreadPoints(n);
      const crossings: [number, number][] = [];
      for (let a = 0; a < n; a++)
        for (let b = a + 1; b < n; b++)
          for (let c = a + 1; c < b; c++)
            for (let d = b + 1; d < n; d++) {
              const [[ax, ay], [bx, by], [cx, cy], [dx, dy]] = [p[a]!, p[b]!, p[c]!, p[d]!];
              const den = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx);
              const t = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / den;
              expect(t).toBeGreaterThan(0);
              expect(t).toBeLessThan(1);
              crossings.push([ax + t * (bx - ax), ay + t * (by - ay)]);
            }
      crossings.forEach(([x, y], i) =>
        crossings
          .slice(0, i)
          .forEach(([u, v]) => expect(Math.hypot(x - u, y - v)).toBeGreaterThan(0.002)),
      );
      expect(1 + (n * (n - 1)) / 2 + crossings.length).toBe(chordRegions(n));
    }
  });
});
