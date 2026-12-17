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
