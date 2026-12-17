import {
  floatPolygon,
  machinAfter,
  oddSeriesAfter,
  polygonBounds,
  sharedDecimals,
} from '@domain/numbers';
import { computeDigits } from './digits';

/** Doublings of a hexagon: 4 give Archimedes' 96 sides. */
export const ARCHIMEDES_DOUBLINGS = 4;
export const MAX_DOUBLINGS = 30;
/** Enough to show more decimals than 30 steps of the fastest method can fix. */
const PLACES = 60;
const PI = computeDigits('machin', PLACES);

const correctDecimals = (value: string): number => sharedDecimals(value, PI);

export interface Squeeze {
  readonly sides: bigint;
  readonly lower: string;
  readonly upper: string;
  /** Decimals on which both bounds agree, so π must have them too. */
  readonly certain: number;
}

/** Use case: π between two polygons, after doubling the sides of a hexagon. */
export function squeezePi(doublings: number): Squeeze {
  const { sides, lower, upper } = polygonBounds(doublings, PLACES);
  return { sides, lower, upper, certain: sharedDecimals(lower, upper) };
}

/** A float written with 15 decimals, as a screen would show it. */
const FLOAT_PLACES = 15;

export interface RoundingStep {
  readonly sides: bigint;
  readonly float: string;
  readonly floatCorrect: number;
  readonly exact: string;
  readonly exactCorrect: number;
}

/**
 * Use case: the same inner polygon on ordinary computer numbers and on whole
 * numbers, after 0, 1, 2, … doublings. The first gets better, then falls to 0.
 */
export function roundingSteps(): readonly RoundingStep[] {
  return Array.from({ length: MAX_DOUBLINGS + 1 }, (_, doublings) => {
    const { sides, lower } = polygonBounds(doublings, PLACES);
    const float = floatPolygon(doublings).toFixed(FLOAT_PLACES);
    return {
      sides,
      float,
      floatCorrect: correctDecimals(float),
      exact: lower.slice(0, FLOAT_PLACES + 2),
      exactCorrect: correctDecimals(lower),
    };
  });
}

export type RoundingPhase = 'better' | 'worse' | 'zero';

/** Whether the float is still improving at this step, past its best, or lost altogether. */
export function roundingPhase(steps: readonly RoundingStep[], at: number): RoundingPhase {
  if (Number(steps[at]?.float) === 0) return 'zero';
  const best = Math.max(...steps.map((s) => s.floatCorrect));
  return at > steps.findIndex((s) => s.floatCorrect === best) ? 'worse' : 'better';
}

export const PI_METHODS = ['series', 'polygon', 'machin'] as const;
export type PiMethod = (typeof PI_METHODS)[number];
export const MAX_STEPS = 30;

export interface MethodResult {
  readonly method: PiMethod;
  readonly value: string;
  readonly correct: number;
}

/** Use case: what each method knows after the same number of steps (terms or doublings). */
export function compareMethods(steps: number): readonly MethodResult[] {
  const values: Record<PiMethod, string> = {
    series: oddSeriesAfter(steps, PLACES),
    polygon: polygonBounds(steps, PLACES).lower,
    machin: machinAfter(steps, PLACES),
  };
  return PI_METHODS.map((method) => ({
    method,
    value: values[method],
    correct: correctDecimals(values[method]),
  }));
}
