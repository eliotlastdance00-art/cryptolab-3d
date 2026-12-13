import type { Step, StepValue, Traced } from '../shared/trace';
import { isInfinity, scalarMultiplyTrace, type Curve, type Point } from './curve';

const pointState = (P: Point): Record<string, StepValue> =>
  isInfinity(P) ? { point: 'infinity' } : { x: P.x, y: P.y };

/**
 * k·P by double-and-add as a trace: one "double" step per bit of k and an
 * extra "add" step for every 1 bit. `scalar` is the multiple of P reached so
 * far; highlights index the bits of k, most significant first.
 */
export function scalarMultiplySteps(c: Curve, k: bigint, P: Point): Traced<Point> {
  const { result, steps } = scalarMultiplyTrace(c, k, P);
  // The accumulator starts at 𝒪 (0·P).
  const trace: Step[] = [
    { id: 'start', labelKey: 'ec.start', state: { scalar: 0n, point: 'infinity' }, highlight: [] },
  ];

  let scalar = 0n;
  steps.forEach((s, i) => {
    const bits = [{ start: i, end: i + 1 }];
    scalar *= 2n;
    trace.push({
      id: `bit${i}.double`,
      labelKey: 'ec.double',
      state: { bit: s.bit, scalar, ...pointState(s.afterDouble) },
      highlight: bits,
    });
    if (s.bit) {
      scalar += 1n;
      trace.push({
        id: `bit${i}.add`,
        labelKey: 'ec.add',
        state: { bit: s.bit, scalar, ...pointState(s.afterAdd) },
        highlight: bits,
      });
    }
  });
  return { result, trace };
}
