import { makeCurve, scalarMultiply, type Point } from './curve';
import { scalarMultiplySteps } from './scalarSteps';

const curve = makeCurve(2n, 2n, 17n);
const G: Point = { x: 5n, y: 1n };

describe('scalarMultiplySteps', () => {
  it('doubles for every bit of k and adds for every 1 bit (k = 5 = 101₂)', () => {
    const { trace, result } = scalarMultiplySteps(curve, 5n, G);
    expect(trace.map((s) => s.labelKey)).toEqual([
      'ec.start',
      'ec.double',
      'ec.add',
      'ec.double',
      'ec.double',
      'ec.add',
    ]);
    expect(trace.map((s) => s.state.scalar)).toEqual([0n, 0n, 1n, 2n, 4n, 5n]);
    expect(trace.at(-1)!.state).toMatchObject(result);
    expect(result).toEqual(scalarMultiply(curve, 5n, G));
    expect(trace[3]!.highlight).toEqual([{ start: 1, end: 2 }]);
  });

  it('marks the point at infinity', () => {
    const { trace } = scalarMultiplySteps(curve, 19n, G);
    expect(trace[0]!.state.point).toBe('infinity');
    expect(trace.at(-1)!.state.point).toBe('infinity');
  });

  it('k = 0 leaves only the start step', () => {
    expect(scalarMultiplySteps(curve, 0n, G).trace).toHaveLength(1);
  });
});
