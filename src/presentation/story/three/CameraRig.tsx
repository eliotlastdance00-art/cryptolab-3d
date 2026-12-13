import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { PerspectiveCamera, Vector3 } from 'three';
import type { GenesisSceneId } from '@application/index';

/** One camera pose per scene: where it stands and what it looks at. */
const POSES: Record<GenesisSceneId, { pos: Vector3; look: Vector3 }> = {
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
export function CameraRig({ scene, motion }: { scene: GenesisSceneId; motion: boolean }) {
  const look = useRef(POSES.letter.look.clone());
  const offset = useRef(-1);
  useFrame((state, delta) => {
    const { camera, size } = state;
    // Lens shift: on wide screens the caption panel covers the left; move the
    // optical centre right so the subject sits in the open part of the frame.
    const shift = size.width > 820 ? Math.min(528, size.width * 0.4) / 2 : 0;
    if (camera instanceof PerspectiveCamera && shift !== offset.current) {
      offset.current = shift;
      if (shift > 0)
        camera.setViewOffset(size.width, size.height, -shift, 0, size.width, size.height);
      else camera.clearViewOffset();
    }
    const pose = POSES[scene];
    const k = motion ? 1 - Math.exp(-delta * 1.8) : 1;
    camera.position.lerp(pose.pos, k);
    look.current.lerp(pose.look, k);
    // A slow breathing drift keeps a still frame alive without pulling focus.
    const drift = motion ? Math.sin(state.clock.elapsedTime * 0.25) * 0.06 : 0;
    camera.position.x += drift * k * 0.1;
    camera.lookAt(look.current);
  });
  return null;
}
