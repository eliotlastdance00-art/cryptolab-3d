import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Color, Vector3, type Group, type Mesh, type MeshBasicMaterial } from 'three';
import type { GenesisField } from '@application/index';
import { fieldColor } from '../../scenes/fieldColors';
import { seeded, STORY_COLORS } from './glyphs';

/** Byte → length in scene units: the 80-byte header spans 4 units. */
const UNIT = 4 / 80;
export const BLOCK_CENTER = new Vector3(0, 2.45, -0.2);

/**
 * Choreography (wire order carries meaning, so the fields overlap in sequence):
 * each starts a little sooner after the previous one (shrinking gaps), the two
 * 32-byte fields travel furthest, and the whole bar flashes once when it fuses.
 */
const DELAYS = [0, 0.16, 0.3, 0.42, 0.52, 0.6];
const TRAVEL = 0.95;

interface Props {
  readonly fields: readonly GenesisField[];
  readonly assembled: boolean;
  /** Seconds since assembly started (null before). */
  readonly visible: boolean;
  readonly found: boolean;
  readonly motion: boolean;
}

export function HeaderBlock({ fields, assembled, visible, found, motion }: Props) {
  const group = useRef<Group>(null);
  const meshes = useRef<(Mesh | null)[]>([]);
  const since = useRef<number | null>(null);
  const amber = useMemo(() => new Color(STORY_COLORS.genesis), []);

  const layout = useMemo(() => {
    const rand = seeded(80);
    return fields.map((f) => {
      const length = (f.end - f.start) * UNIT;
      const slot = new Vector3((f.start + (f.end - f.start) / 2) * UNIT - 2, 0, 0);
      const scattered = new Vector3(
        (rand() - 0.5) * 6,
        (rand() - 0.2) * 2.4,
        (rand() - 0.5) * 3 - 1,
      );
      return {
        key: f.key,
        length,
        slot,
        scattered,
        color: new Color(fieldColor(fields.indexOf(f))),
      };
    });
  }, [fields]);

  useFrame((state) => {
    if (!group.current) return;
    group.current.visible = visible;
    if (!visible) return;
    if (assembled && since.current === null) since.current = state.clock.elapsedTime;
    if (!assembled) since.current = null;
    const t = since.current === null ? -1 : state.clock.elapsedTime - since.current;
    layout.forEach((l, i) => {
      const mesh = meshes.current[i];
      if (!mesh) return;
      const local = motion
        ? Math.min(1, Math.max(0, (t - (DELAYS[i] ?? 0)) / TRAVEL))
        : t >= 0
          ? 1
          : 0;
      const k = 1 - (1 - local) ** 3; // ease-out cubic: fast start, gentle landing
      const idle =
        since.current === null && motion ? Math.sin(state.clock.elapsedTime * 0.6 + i) * 0.08 : 0;
      mesh.position.lerpVectors(l.scattered, l.slot, k).setY(mesh.position.y + idle);
      mesh.rotation.set((1 - k) * (i + 1) * 0.6, (1 - k) * (i + 2) * 0.4, 0);
      // Fuse: once all fields land, the block glows amber; found → it stays amber.
      const fused = t > (DELAYS.at(-1) ?? 0) + TRAVEL;
      const flash = fused && motion ? Math.max(0, 1 - (t - 1.55) * 1.6) : 0;
      (mesh.material as MeshBasicMaterial).color
        .copy(l.color)
        .lerp(amber, found ? 0.85 : flash * 0.8);
    });
  });

  return (
    <group ref={group} position={BLOCK_CENTER}>
      {layout.map((l, i) => (
        <mesh key={l.key} ref={(m) => void (meshes.current[i] = m)} position={l.scattered}>
          <boxGeometry args={[l.length * 0.97, 0.34, 0.34]} />
          <meshBasicMaterial color={l.color} transparent opacity={0.9} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}
