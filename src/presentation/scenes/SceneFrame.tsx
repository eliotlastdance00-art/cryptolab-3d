import { useRef, type ReactNode, type RefObject } from 'react';

/**
 * Wraps a <Canvas> in a stable DOM element that drei <Html> labels portal into.
 * Without a stable portal, drei recreates the label root when its default target
 * appears after the first commit and the first label renders empty.
 */
export function SceneFrame({
  children,
}: {
  children: (overlay: RefObject<HTMLDivElement>) => ReactNode;
}) {
  const overlay = useRef<HTMLDivElement>(null);
  return (
    <div className="scene-frame" ref={overlay}>
      {/* The div is committed before the Canvas mounts its scene, so labels always see it set. */}
      {children(overlay as RefObject<HTMLDivElement>)}
    </div>
  );
}
