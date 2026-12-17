import { useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from 'react';
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Line,
  LineBasicMaterial,
  Object3D,
  type InstancedMesh,
} from 'three';
import { INITIAL_SUBSIDY_SAT, MAX_SUPPLY_SAT, SUBSIDY_ERAS } from '@application/index';
import { STORY_COLORS } from './glyphs';

export const STAIRS_CENTER = [9, 0.4, -3] as const;
const STEP = 0.2;
const BAR_HEIGHT = 3;
const CAP_HEIGHT = 3.6;
/** All eras side by side, with room for the ceiling's label. */
export const STAIRS_BOX = { width: 7.6, height: 4.6 } as const;
const x0 = -((SUBSIDY_ERAS.length - 1) * STEP) / 2;
const ratio = (a: bigint, b: bigint) => Number((a * 1_000_000n) / b) / 1_000_000;

/**
 * The rule as a shape: one bar per halving era, each half the one before, and
 * the supply curve climbing to a ceiling it never crosses. Bars up to the
 * chosen era are lit; the rest wait in the dark.
 */
export function SubsidyStairs({
  visible,
  era,
  capLabel,
  motion,
  overlay,
}: {
  visible: boolean;
  era: number;
  capLabel: string;
  motion: boolean;
  overlay: RefObject<HTMLDivElement>;
}) {
  const bars = useRef<InstancedMesh>(null);
  const shown = useRef(0);
  const colors = useMemo(
    () => ({
      past: new Color(STORY_COLORS.data),
      now: new Color(STORY_COLORS.genesis),
      later: new Color(STORY_COLORS.structure).multiplyScalar(0.35),
    }),
    [],
  );

  const curveGeometry = useMemo(() => {
    const points = SUBSIDY_ERAS.flatMap((e, i) => [
      x0 + i * STEP + STEP / 2,
      ratio(e.supplySat, MAX_SUPPLY_SAT) * CAP_HEIGHT,
      0.2,
    ]);
    const g = new BufferGeometry();
    g.setAttribute(
      'position',
      new BufferAttribute(new Float32Array([x0 - STEP / 2, 0, 0.2, ...points]), 3),
    );
    return g;
  }, []);
  const capGeometry = useMemo(() => {
    const g = new BufferGeometry();
    const w = x0 - STEP;
    g.setAttribute(
      'position',
      new BufferAttribute(new Float32Array([w, CAP_HEIGHT, 0.2, -w, CAP_HEIGHT, 0.2]), 3),
    );
    return g;
  }, []);
  const curve = useMemo(
    () =>
      new Line(
        curveGeometry,
        new LineBasicMaterial({ color: STORY_COLORS.genesis, transparent: true, opacity: 0.95 }),
      ),
    [curveGeometry],
  );
  useEffect(
    () => () => {
      curveGeometry.dispose();
      capGeometry.dispose();
      (curve.material as LineBasicMaterial).dispose();
    },
    [curveGeometry, capGeometry, curve],
  );

  useLayoutEffect(() => {
    const mesh = bars.current;
    if (!mesh) return;
    const o = new Object3D();
    SUBSIDY_ERAS.forEach((e, i) => {
      const h = Math.max(0.02, ratio(e.subsidySat, INITIAL_SUBSIDY_SAT) * BAR_HEIGHT);
      o.position.set(x0 + i * STEP, h / 2, 0);
      o.scale.set(STEP * 0.72, h, STEP * 0.72);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      mesh.setColorAt(i, i < era ? colors.past : i === era ? colors.now : colors.later);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [era, colors]);

  useFrame((_, delta) => {
    // The curve draws itself up to the chosen era.
    const target = era + 2;
    shown.current = motion
      ? shown.current + (target - shown.current) * (1 - Math.exp(-delta * 4))
      : target;
    curve.geometry.setDrawRange(0, Math.max(2, Math.round(shown.current)));
  });

  return (
    <group position={STAIRS_CENTER} visible={visible}>
      <instancedMesh ref={bars} args={[undefined, undefined, SUBSIDY_ERAS.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <primitive object={curve} />
      <lineSegments geometry={capGeometry}>
        <lineBasicMaterial color={STORY_COLORS.miss} transparent opacity={0.8} />
      </lineSegments>
      {visible && (
        <Html
          position={[-x0 + 0.2, CAP_HEIGHT + 0.08, 0.2]}
          style={{ transform: 'translate(-100%, -100%)' }}
          portal={overlay}
          zIndexRange={[10, 0]}
        >
          <span className="story-tag is-miss">{capLabel}</span>
        </Html>
      )}
    </group>
  );
}
