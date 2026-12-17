import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { PerspectiveCamera, Vector3 } from 'three';
import type { GenesisSceneId } from '@application/index';
import { covered, fitDistance, type Box } from './framing';

/** Where the camera stands and what it looks at. */
export interface Pose {
  readonly pos: Vector3;
  readonly look: Vector3;
  /** The subject's size around `look`; the camera steps back until it fits the open frame. */
  readonly fit?: (stage: Box) => Box;
}

/** Chapter 1: one pose per scene. */
export const GENESIS_POSES: Record<GenesisSceneId, Pose> = {
  letter: { pos: new Vector3(0, 2.6, 8.6), look: new Vector3(0, 2.4, 3.6) },
  headline: { pos: new Vector3(0.9, 2.15, 2.2), look: new Vector3(0, 1.62, -0.62) },
  assemble: { pos: new Vector3(0.3, 3.0, 5.6), look: new Vector3(0.1, 2.2, -0.2) },
  mine: { pos: new Vector3(3.6, 2.6, 5.4), look: new Vector3(1.3, 1.9, -0.2) },
  witness: { pos: new Vector3(-0.2, 3.1, 8.4), look: new Vector3(0.7, 1.9, -0.2) },
};

/**
 * Moves the camera between poses with exponential damping: framerate-independent,
 * interruptible mid-flight (a new scene simply becomes the new target), and with
 * reduced motion it cuts straight to the pose.
 */
export function CameraRig({ pose, motion }: { pose: Pose; motion: boolean }) {
  const look = useRef(pose.look.clone());
  const framed = useRef('');
  const target = useRef(new Vector3());
  useFrame((state, delta) => {
    const { camera, size } = state;
    const { width, height } = size;
    // Lens shift: on wide screens the caption panel covers the left and the
    // timeline the bottom; move the optical centre to the middle of what is open.
    const { left, bottom } = covered(size);
    if (camera instanceof PerspectiveCamera && framed.current !== `${width}x${height}`) {
      framed.current = `${width}x${height}`;
      if (left > 0) camera.setViewOffset(width, height, -left / 2, bottom / 2, width, height);
      else camera.clearViewOffset();
    }
    target.current.copy(pose.pos);
    if (pose.fit && camera instanceof PerspectiveCamera) {
      const back = target.current.sub(pose.look);
      const distance = Math.max(back.length(), fitDistance(pose.fit(size), size, camera.fov));
      back.setLength(distance).add(pose.look);
    }
    const k = motion ? 1 - Math.exp(-delta * 1.8) : 1;
    camera.position.lerp(target.current, k);
    look.current.lerp(pose.look, k);
    // A slow breathing drift keeps a still frame alive without pulling focus.
    const drift = motion ? Math.sin(state.clock.elapsedTime * 0.25) * 0.06 : 0;
    camera.position.x += drift * k * 0.1;
    camera.lookAt(look.current);
  });
  return null;
}
