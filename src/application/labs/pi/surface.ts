import { sphereCircle } from '@domain/geometry';

export const SURFACES = ['plane', 'sphere'] as const;
export type Surface = (typeof SURFACES)[number];

/** How far the circle's edge may be from its centre, as an angle on the sphere. */
export const MIN_REACH = 1;
export const MAX_REACH = 180;

/**
 * Use case: the same radius walked on a flat surface and on a sphere of radius
 * 1. Dropping the condition "the surface is flat" is the only difference.
 */
export function circleOn(surface: Surface, reach: number) {
  const onSphere = sphereCircle(reach);
  if (surface === 'sphere') return onSphere;
  const { radius } = onSphere;
  return { radius, circumference: 2 * Math.PI * radius, ratio: Math.PI };
}
