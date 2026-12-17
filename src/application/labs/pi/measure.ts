import { inscribedRatio, outline, perimeter, SHAPES, widest, type Shape } from '@domain/geometry';

export { inscribedRatio, SHAPES, type Shape };

/** Shapes the learner may compare with the circle. */
export const OTHER_SHAPES = SHAPES.filter((s) => s !== 'circle');

/** Diameters the learner can choose, in centimetres. */
export const MIN_SIZE = 1;
export const MAX_SIZE = 10;
/** An ellipse's height as a percentage of its length; 100 would be a circle. */
export const MIN_SQUASH = 5;
export const MAX_SQUASH = 95;

export interface Measurement {
  readonly points: readonly (readonly [x: number, y: number])[];
  /** The two points farthest apart. */
  readonly widest: ReturnType<typeof widest>;
  readonly perimeter: number;
  readonly ratio: number;
  /** True when the ratio is π, as far as a 720-sided measurement can tell. */
  readonly isPi: boolean;
}

/**
 * Use case: draw a shape with this greatest width and measure it. The length
 * is added up from many short pieces, never taken from a formula: a formula
 * with π in it would prove nothing about π.
 */
export function measureShape(shape: Shape, size: number, squashPercent = 100): Measurement {
  const unit = outline(shape, squashPercent / 100);
  const k = size / widest(unit).length;
  const points = unit.map(([x, y]) => [x * k, y * k] as const);
  const span = widest(points);
  const length = perimeter(points);
  const ratio = length / span.length;
  return {
    points,
    widest: span,
    perimeter: length,
    ratio,
    isPi: Math.abs(ratio - Math.PI) < 1e-4,
  };
}
