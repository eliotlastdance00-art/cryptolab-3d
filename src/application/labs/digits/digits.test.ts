import { COMPUTE_TASKS } from '../../compute/tasks';
import { DIGITS_CHECKPOINTS } from './checkpoints';
import { computeDigits, crossCheck, MAX_SKIPPED_TERM, searchDigits, SHANKS_TERM } from './digits';
import { DIGITS_LAB } from './manifest';
import {
  ARCHIMEDES_DOUBLINGS,
  compareMethods,
  roundingPhase,
  roundingSteps,
  squeezePi,
} from './methods';
import { DECIMAL_GUESSES } from './parts';

describe('squeezePi', () => {
  it('fixes 2 decimals with 96 sides, and that is one of the guesses', () => {
    const { sides, certain } = squeezePi(ARCHIMEDES_DOUBLINGS);
    expect([sides, certain]).toEqual([96n, 2]);
    expect(DECIMAL_GUESSES).toContain(certain);
  });
});

describe('roundingSteps', () => {
  const steps = roundingSteps();

  it('lets whole numbers gain while the float peaks at 7 and falls to 0', () => {
    expect(Math.max(...steps.map((s) => s.floatCorrect))).toBe(7);
    expect(steps.at(-1)).toMatchObject({ floatCorrect: 0, exactCorrect: 18 });
    for (const [i, s] of steps.entries())
      expect(s.exactCorrect).toBeGreaterThanOrEqual(steps[i - 1]?.exactCorrect ?? 0);
  });

  it('names each phase', () => {
    expect([0, 11, 12, 27, 28].map((i) => roundingPhase(steps, i))).toEqual([
      'better',
      'better',
      'worse',
      'worse',
      'zero',
    ]);
  });
});

it('compareMethods ranks the methods after equal steps', () => {
  expect(compareMethods(20).map(({ method, correct }) => [method, correct])).toEqual([
    ['series', 0],
    ['polygon', 12],
    ['machin', 29],
  ]);
});

describe('crossCheck', () => {
  it('agrees to the end without a mistake', () => {
    expect(crossCheck().differsAt).toBeUndefined();
  });

  it('shows where a left-out term does its harm, up to the last one on offer', () => {
    expect(crossCheck(SHANKS_TERM).differsAt).toBe(528);
    expect(crossCheck(MAX_SKIPPED_TERM).differsAt).toBeLessThan(1_000);
  });
});

describe('searchDigits', () => {
  const pi = computeDigits('machin', 1_000);
  it('finds digits and refuses anything else', () => {
    expect(searchDigits(pi, '999999')).toBe(762);
    expect(searchDigits(pi, '0000000')).toBeUndefined();
    expect(searchDigits(pi, '.')).toBeUndefined();
  });
});

it('runs as a compute task', () => {
  const pi = COMPUTE_TASKS['pi-digits']({ formula: 'gauss', decimals: 100 }, () => undefined);
  expect(pi).toBe(computeDigits('machin', 100));
});

it('computes the truth of its questions', () => {
  expect(DIGITS_CHECKPOINTS.map((c) => c.truth())).toEqual([14, true]);
  expect(DIGITS_CHECKPOINTS[1]?.explain(true as never).params).toEqual({ at: 762 });
});

it('keeps the searched digits out of shared links', () => {
  expect(Object.keys(DIGITS_LAB.share)).toEqual([
    'part',
    'doublings',
    'floats',
    'steps',
    'size',
    'mistake',
    'skipped',
  ]);
});
