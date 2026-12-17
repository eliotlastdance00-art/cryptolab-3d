import { invariant } from '../shared/DomainError';

/**
 * A circle drawn on a sphere of radius 1: every point `degrees` away from the
 * pole, walking along the surface. Its radius is that walk; its edge is an
 * ordinary circle of radius sin(degrees), so it grows more slowly than the walk.
 */
export function sphereCircle(degrees: number) {
  invariant(degrees > 0 && degrees <= 180, `degrees must be in (0, 180]: ${degrees}`);
  const radius = (degrees * Math.PI) / 180;
  const circumference = 2 * Math.PI * Math.sin(radius);
  return { radius, circumference, ratio: (180 * Math.sin(radius)) / degrees };
}
