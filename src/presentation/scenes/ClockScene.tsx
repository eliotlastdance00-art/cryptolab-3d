import { useMemo, useRef, type RefObject } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html, Line, OrbitControls, QuadraticBezierLine } from '@react-three/drei';
import { Vector3, type Mesh } from 'three';
import { SceneFrame } from './SceneFrame';

export interface ClockSceneProps {
  readonly n: number;
  readonly active?: number | undefined;
  /** Residues visited in order (drawn as a rising 3D path). */
  readonly path?: readonly number[] | undefined;
  readonly pairs?: readonly { readonly a: number; readonly inverse: number }[] | undefined;
  readonly dimmed?: readonly number[] | undefined;
  /** Draw the integers 0…helixTo as a helix winding around the clock. */
  readonly helixTo?: number | undefined;
}

const R = 3;
const COLORS = {
  idle: '#94a3b8',
  active: '#5eead4',
  path: '#818cf8',
  dim: '#334155',
  ring: '#24304f',
} as const;

type V3 = [number, number, number];

/** Residue k on a flat clock in the XZ plane: 0 at the top, increasing clockwise. */
function onClock(k: number, n: number, y = 0, radius = R): V3 {
  const t = (2 * Math.PI * k) / n;
  return [radius * Math.sin(t), y, -radius * Math.cos(t)];
}

function Helix({ to, n }: { to: number; n: number }) {
  const { points, end } = useMemo(() => {
    const laps = Math.max(Math.abs(to) / n, 1);
    const pitch = Math.min(1.2, 3.5 / laps); // cap total height so the spiral stays on screen
    const samples = Math.min(Math.max(Math.abs(to) * 8, 2), 2400);
    const pts: V3[] = [];
    for (let i = 0; i <= samples; i++) {
      const k = (to * i) / samples;
      pts.push(onClock(k, n, (k / n) * pitch));
    }
    return { points: pts, end: pts[pts.length - 1] ?? onClock(0, n) };
  }, [to, n]);

  const foot = onClock(to, n);
  return (
    <>
      <Line points={points} color={COLORS.path} lineWidth={2} />
      <Line
        points={[end, foot]}
        color={COLORS.active}
        lineWidth={1.5}
        dashed
        dashSize={0.15}
        gapSize={0.1}
      />
      <mesh position={end}>
        <sphereGeometry args={[0.12, 16, 16]} />
        <meshStandardMaterial color={COLORS.path} emissive={COLORS.path} emissiveIntensity={0.6} />
      </mesh>
    </>
  );
}

/** Glowing marker that glides to the active residue. */
function ActiveMarker({ target }: { target: V3 }) {
  const ref = useRef<Mesh>(null);
  const goal = useMemo(() => new Vector3(...target), [target]);
  useFrame((_, dt) => {
    ref.current?.position.lerp(goal, Math.min(1, dt * 8));
  });
  return (
    <mesh ref={ref} position={target}>
      <sphereGeometry args={[0.26, 24, 24]} />
      <meshStandardMaterial
        color={COLORS.active}
        emissive={COLORS.active}
        emissiveIntensity={0.8}
        transparent
        opacity={0.85}
      />
    </mesh>
  );
}

function Clock({
  n,
  active,
  path = [],
  pairs = [],
  dimmed = [],
  helixTo,
  overlay,
}: ClockSceneProps & { overlay: RefObject<HTMLDivElement> }) {
  const dimSet = useMemo(() => new Set(dimmed), [dimmed]);
  const pathSet = useMemo(() => new Set(path), [path]);
  const pathPoints = useMemo(() => path.map((v, i) => onClock(v, n, i * 0.18)), [path, n]);
  const activeTarget = useMemo<V3 | undefined>(() => {
    if (active === undefined) return undefined;
    const y = path.length ? (path.length - 1) * 0.18 : 0;
    return onClock(active, n, y);
  }, [active, n, path.length]);

  return (
    <group>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[R, 0.035, 16, 160]} />
        <meshStandardMaterial color={COLORS.ring} emissive="#4338ca" emissiveIntensity={0.3} />
      </mesh>

      {Array.from({ length: n }, (_, k) => {
        const color = dimSet.has(k) ? COLORS.dim : pathSet.has(k) ? COLORS.path : COLORS.idle;
        return (
          <group key={k}>
            <mesh position={onClock(k, n)}>
              <sphereGeometry args={[0.13, 16, 16]} />
              <meshStandardMaterial color={color} />
            </mesh>
            <Html
              position={onClock(k, n, 0, R * 1.17)}
              center
              zIndexRange={[10, 0]}
              portal={overlay}
            >
              <span
                className={`clock-label${k === active ? ' is-active' : ''}${dimSet.has(k) ? ' is-dim' : ''}`}
              >
                {k}
              </span>
            </Html>
          </group>
        );
      })}

      {pathPoints.length > 1 && <Line points={pathPoints} color={COLORS.path} lineWidth={2.5} />}
      {pathPoints.map((p, i) => (
        <Line key={i} points={[p, [p[0], 0, p[2]]]} color={COLORS.dim} lineWidth={1} />
      ))}

      {pairs.map(({ a, inverse }) => {
        if (a === inverse) {
          return (
            <mesh key={a} position={onClock(a, n)} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.28, 0.025, 8, 32]} />
              <meshStandardMaterial color={COLORS.path} />
            </mesh>
          );
        }
        const start = onClock(a, n);
        const end = onClock(inverse, n);
        const mid: V3 = [(start[0] + end[0]) * 0.35, 1.4, (start[2] + end[2]) * 0.35];
        const hot = a === active || inverse === active;
        return (
          <QuadraticBezierLine
            key={a}
            start={start}
            end={end}
            mid={mid}
            color={hot ? COLORS.active : COLORS.path}
            lineWidth={hot ? 3 : 1.5}
          />
        );
      })}

      {helixTo !== undefined && <Helix to={helixTo} n={n} />}
      {activeTarget && <ActiveMarker target={activeTarget} />}
    </group>
  );
}

export default function ClockScene(props: ClockSceneProps) {
  return (
    <SceneFrame>
      {(overlay) => (
        <Canvas camera={{ position: [0, 6.5, 7.5], fov: 45 }} dpr={[1, 2]}>
          <ambientLight intensity={0.6} />
          <directionalLight position={[5, 8, 4]} intensity={1.3} />
          <Clock {...props} overlay={overlay} />
          <OrbitControls enablePan={false} minDistance={5} maxDistance={18} target={[0, 0.6, 0]} />
        </Canvas>
      )}
    </SceneFrame>
  );
}
