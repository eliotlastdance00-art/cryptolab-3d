import { defined, invariant } from '../shared/DomainError';

export type PlanePoint = readonly [x: number, y: number];

export const SHAPES = ['circle', 'square', 'triangle', 'ellipse', 'reuleaux'] as const;
export type Shape = (typeof SHAPES)[number];

/** Divisible by 3 and 4, so corners of every shape are always among the points. */
const SAMPLES = 720;

const onCircle = (angle: number, r = 1, [cx, cy]: PlanePoint = [0, 0]): PlanePoint => [
  cx + r * Math.cos(angle),
  cy + r * Math.sin(angle),
];
const regular = (corners: number, turn: number): PlanePoint[] =>
  Array.from({ length: corners }, (_, i) => onCircle(turn + (2 * Math.PI * i) / corners));

/** Joins the corners, each side (straight by default) cut into equal parts. */
function trace(
  corners: readonly PlanePoint[],
  side: (from: PlanePoint, to: PlanePoint, t: number, index: number) => PlanePoint = (a, b, t) => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
  ],
): PlanePoint[] {
  const parts = SAMPLES / corners.length;
  return corners.flatMap((from, i) => {
    const to = defined(corners[(i + 1) % corners.length], 'corner');
    return Array.from({ length: parts }, (_, k) => side(from, to, k / parts, i));
  });
}

/**
 * The outline of a shape as closely spaced points, at some fixed size.
 * `squash` is an ellipse's height over its length; other shapes ignore it.
 */
export function outline(shape: Shape, squash = 1): readonly PlanePoint[] {
  invariant(squash > 0 && squash <= 1, `squash must be in (0, 1]: ${squash}`);
  switch (shape) {
    case 'circle':
      return regular(SAMPLES, 0);
    case 'ellipse':
      return regular(SAMPLES, 0).map(([x, y]) => [x, y * squash] as const);
    case 'square':
      return trace(regular(4, Math.PI / 4));
    case 'triangle':
      return trace(regular(3, -Math.PI / 2));
    case 'reuleaux': {
      // Each side is an arc around the opposite corner, through the two others.
      const corners = regular(3, -Math.PI / 2);
      return trace(corners, (from, to, t, i) => {
        const centre = defined(corners[(i + 2) % 3], 'corner');
        const start = Math.atan2(from[1] - centre[1], from[0] - centre[0]);
        return onCircle(
          start + (t * Math.PI) / 3,
          Math.hypot(to[0] - from[0], to[1] - from[1]),
          centre,
        );
      });
    }
  }
}

const distance = (a: PlanePoint, b: PlanePoint) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Length of the closed polygon through the points: measured, with no formula for the shape. */
export function perimeter(points: readonly PlanePoint[]): number {
  return points.reduce(
    (sum, p, i) => sum + distance(p, defined(points[(i + 1) % points.length], 'point')),
    0,
  );
}

/** The two points farthest apart: a circle's diameter, and a fair "width" for any shape. */
export function widest(points: readonly PlanePoint[]) {
  let best = { from: defined(points[0], 'point'), to: defined(points[0], 'point'), length: 0 };
  points.forEach((from, i) => {
    for (let j = i + 1; j < points.length; j++) {
      const to = defined(points[j], 'point');
      const length = distance(from, to);
      // Many pairs tie on a circle; rounding must not pick among them, so the first stays.
      if (length > best.length * (1 + 1e-9)) best = { from, to, length };
    }
  });
  return best;
}

/**
 * Perimeter over diameter of the regular polygon inside a circle, after
 * doubling a hexagon's sides `doublings` times. Archimedes' way: only square
 * roots, so π is never put in.
 */
export function inscribedRatio(doublings: number): { sides: number; ratio: number } {
  invariant(Number.isInteger(doublings) && doublings >= 0, `doublings must be ≥ 0: ${doublings}`);
  let sides = 6;
  let side = 1; // in a circle of radius 1
  for (let i = 0; i < doublings; i++) {
    side /= Math.sqrt(2 + Math.sqrt(4 - side * side));
    sides *= 2;
  }
  return { sides, ratio: (sides * side) / 2 };
}
