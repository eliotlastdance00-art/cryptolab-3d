import { invariant } from '../shared/DomainError';

/**
 * The most regions a disc is cut into when n points on its circle are all
 * joined. Counted, not looked up: every chord adds one region, and so does
 * every crossing of two chords (no three meet in one inner point).
 */
export function chordRegions(points: number): number {
  invariant(Number.isSafeInteger(points) && points >= 1, `points must be ≥ 1: ${points}`);
  let chords = 0;
  let crossings = 0;
  for (let a = 0; a < points; a++)
    for (let b = a + 1; b < points; b++) {
      chords++;
      // A chord from c (between a and b) to d (beyond b) crosses the chord a–b once.
      crossings += (b - a - 1) * (points - b - 1);
    }
  return 1 + chords + crossings;
}

/**
 * n points on the unit circle, unevenly spaced so that no three chords meet in
 * one inner point. Evenly spaced ones would lie: a regular hexagon has 30
 * regions, not 31. Good for drawing up to MAX_DRAWN_POINTS.
 */
export const MAX_DRAWN_POINTS = 10;
export function spreadPoints(n: number): readonly (readonly [x: number, y: number])[] {
  return Array.from({ length: n }, (_, i) => {
    const angle = (2 * Math.PI * (i + 0.3 * Math.sin(3 * i + 1))) / n;
    return [Math.cos(angle), Math.sin(angle)] as const;
  });
}
