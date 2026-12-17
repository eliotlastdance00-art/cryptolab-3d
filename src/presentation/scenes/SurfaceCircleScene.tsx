import { useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { Line, OrbitControls } from '@react-three/drei';
import type { Surface } from '@application/index';

export interface SurfaceCircleSceneProps {
  readonly surface: Surface;
  /** The circle's radius as an angle on the sphere, in degrees. */
  readonly reach: number;
}

const R = 1.6;
/** The widest flat circle that still fits the view. */
const FLAT_LIMIT = 2.7;

/** A point of the circle's edge (or of its radius) at `angle` from the pole, turned by `turn`. */
const onSphere = (angle: number, turn: number) =>
  [
    R * Math.sin(angle) * Math.cos(turn),
    R * Math.cos(angle),
    R * Math.sin(angle) * Math.sin(turn),
  ] as const;

const STEPS = 128;
const range = Array.from({ length: STEPS + 1 }, (_, i) => i / STEPS);

/** Parallels and meridians every 30°, so the surface reads as round. */
const GRID = [
  ...[30, 60, 90, 120, 150].map((d) =>
    range.map((s) => onSphere((d * Math.PI) / 180, s * 2 * Math.PI)),
  ),
  ...[0, 30, 60, 90, 120, 150].map((d) =>
    range.map((s) => onSphere(s * 2 * Math.PI, (d * Math.PI) / 180)),
  ),
];

function Drawing({ surface, reach }: SurfaceCircleSceneProps) {
  const angle = (reach * Math.PI) / 180;
  const flat = surface === 'plane';
  const { edge, radius } = useMemo(() => {
    const flatPoint = (walk: number, turn: number) =>
      [R * walk * Math.cos(turn), 0, R * walk * Math.sin(turn)] as const;
    const point = flat ? flatPoint : onSphere;
    return {
      edge: range.map((s) => point(angle, s * 2 * Math.PI)),
      radius: range.map((s) => point(s * angle, Math.PI / 3)),
    };
  }, [flat, angle]);

  return (
    <group scale={flat ? Math.min(1, FLAT_LIMIT / (R * angle)) : 1}>
      {flat ? (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
          <circleGeometry args={[R * angle, 96]} />
          <meshBasicMaterial color="#5eead4" transparent opacity={0.12} side={2} />
        </mesh>
      ) : (
        <>
          {/* Slightly smaller than the sphere, so the lines lie on top of it. */}
          <mesh>
            <sphereGeometry args={[R * 0.985, 48, 32]} />
            <meshStandardMaterial color="#1b2a55" transparent opacity={0.82} />
          </mesh>
          {GRID.map((points, i) => (
            <Line key={i} points={points} color="#818cf8" lineWidth={1} transparent opacity={0.3} />
          ))}
        </>
      )}
      <Line points={edge} color="#5eead4" lineWidth={4} />
      <Line points={radius} color="#fbbf24" lineWidth={4} />
      <mesh position={flat ? [0, 0, 0] : [0, R, 0]}>
        <sphereGeometry args={[0.05, 16, 16]} />
        <meshBasicMaterial color="#e6e9f2" />
      </mesh>
    </group>
  );
}

export default function SurfaceCircleScene(props: SurfaceCircleSceneProps) {
  return (
    <Canvas camera={{ position: [0, 3.4, 4.6], fov: 45 }} dpr={[1, 2]}>
      <ambientLight intensity={0.8} />
      <directionalLight position={[4, 8, 5]} intensity={1.2} />
      <Drawing {...props} />
      <OrbitControls enablePan={false} minDistance={4} maxDistance={10} />
    </Canvas>
  );
}
