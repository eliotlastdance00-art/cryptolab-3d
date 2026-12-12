import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { Canvas } from '@react-three/fiber';
import { Html, Line, OrbitControls } from '@react-three/drei';
import { SceneFrame } from './SceneFrame';

export type PointRole = 'P' | 'Q' | 'R' | 'minusR' | 'G' | 'pub' | 'orbit' | 'current' | 'verify';

export interface XY {
  readonly x: number;
  readonly y: number;
}

export type CurveLine =
  { readonly lambda: number; readonly intercept: number } | { readonly verticalX: number };

export interface TorusSceneProps {
  readonly p: number;
  readonly points: readonly XY[];
  readonly roles: ReadonlyMap<string, PointRole>;
  readonly labels?: readonly {
    readonly point: XY;
    readonly text: string;
    readonly role: PointRole;
  }[];
  readonly line?: CurveLine | undefined;
  readonly orbit?: readonly (XY | null)[] | undefined;
  readonly view: 'flat' | 'torus';
}

export const pointKey = ({ x, y }: XY) => `${x},${y}`;

const COLORS: Record<PointRole | 'idle', string> = {
  idle: '#94a3b8',
  P: '#5eead4',
  Q: '#818cf8',
  R: '#fb923c',
  minusR: '#64748b',
  G: '#5eead4',
  pub: '#fb923c',
  orbit: '#818cf8',
  current: '#fb923c',
  verify: '#86efac',
};
const SIZE = 6; // flat square side
const R_MAJOR = 2.6;
const R_MINOR = 1.1;

type V3 = [number, number, number];

/** 𝔽ₚ × 𝔽ₚ as a flat square (t = 0) or glued into a torus (t = 1), interpolated. */
function project(x: number, y: number, p: number, t: number): V3 {
  const u = (2 * Math.PI * x) / p;
  const v = (2 * Math.PI * y) / p;
  const ring = R_MAJOR + R_MINOR * Math.cos(v);
  const lerp = (flat: number, torus: number) => flat + (torus - flat) * t;
  return [
    lerp((x / p - 0.5) * SIZE, ring * Math.sin(u)),
    lerp(0, R_MINOR * Math.sin(v)),
    lerp((0.5 - y / p) * SIZE, -ring * Math.cos(u)),
  ];
}

/**
 * The line y = λx + c in 𝔽ₚ² drawn as a continuous line on the torus.
 * The slope is taken as λ or λ − p (both hit the same lattice points), whichever wraps less.
 */
function lineSegments(line: CurveLine, p: number): XY[][] {
  if ('verticalX' in line) {
    return [Array.from({ length: 65 }, (_, i) => ({ x: line.verticalX, y: (i / 64) * p }))];
  }
  const m = line.lambda <= p / 2 ? line.lambda : line.lambda - p;
  const samples = Math.max(128, Math.abs(m) * 32);
  let current: XY[] = [];
  const segments: XY[][] = [current];
  let prevY: number | undefined;
  for (let i = 0; i <= samples; i++) {
    const s = (i / samples) * p;
    const y = (((m * s + line.intercept) % p) + p) % p;
    if (prevY !== undefined && Math.abs(y - prevY) > p / 2) {
      current = [];
      segments.push(current); // the line wrapped around the square's edge
    }
    current.push({ x: s, y });
    prevY = y;
  }
  return segments.filter((seg) => seg.length > 1);
}

function useMorph(view: 'flat' | 'torus') {
  const target = view === 'torus' ? 1 : 0;
  const [t, setT] = useState(target);
  const current = useRef(target);
  useEffect(() => {
    const from = current.current;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const k = Math.min(1, (now - start) / 900);
      const eased = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      current.current = from + (target - from) * eased;
      setT(current.current);
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return t;
}

function Field({
  p,
  points,
  roles,
  labels = [],
  line,
  orbit,
  view,
  overlay,
}: TorusSceneProps & { overlay: RefObject<HTMLDivElement> }) {
  const t = useMorph(view);
  const segments = useMemo(() => (line ? lineSegments(line, p) : []), [line, p]);
  const orbitPoints = (orbit ?? []).filter((q): q is XY => q !== null);

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} visible={t < 0.98}>
        <planeGeometry args={[SIZE, SIZE]} />
        <meshBasicMaterial color="#16204a" transparent opacity={0.7 * (1 - t)} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} visible={t > 0.02}>
        <torusGeometry args={[R_MAJOR, R_MINOR, 40, 96]} />
        <meshStandardMaterial color="#1e2a5a" transparent opacity={0.4 * t} depthWrite={false} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} visible={t > 0.02}>
        <torusGeometry args={[R_MAJOR, R_MINOR, 16, 48]} />
        <meshBasicMaterial
          color="#818cf8"
          wireframe
          transparent
          opacity={0.1 * t}
          depthWrite={false}
        />
      </mesh>

      {segments.map((seg, i) => (
        <Line
          key={i}
          points={seg.map((q) => project(q.x, q.y, p, t))}
          color="#5eead4"
          lineWidth={1.4}
          transparent
          opacity={0.75}
        />
      ))}

      {orbitPoints.length > 1 && (
        <Line
          points={orbitPoints.map((q) => project(q.x, q.y, p, t))}
          color={COLORS.orbit}
          lineWidth={1.5}
          transparent
          opacity={0.8}
        />
      )}

      {points.map((q) => {
        const role = roles.get(pointKey(q));
        const big = role && role !== 'orbit';
        return (
          <mesh key={pointKey(q)} position={project(q.x, q.y, p, t)}>
            <sphereGeometry args={[big ? 0.13 : role === 'orbit' ? 0.09 : 0.065, 16, 16]} />
            <meshStandardMaterial
              color={COLORS[role ?? 'idle']}
              emissive={role ? COLORS[role] : '#000000'}
              emissiveIntensity={role ? 0.5 : 0}
            />
          </mesh>
        );
      })}

      {labels.map((l) => (
        <Html
          key={`${l.text}-${pointKey(l.point)}`}
          position={project(l.point.x, l.point.y, p, t)}
          portal={overlay}
          zIndexRange={[10, 0]}
        >
          <span className="point-label" style={{ color: COLORS[l.role] }}>
            {l.text}
          </span>
        </Html>
      ))}
    </group>
  );
}

export default function TorusScene(props: TorusSceneProps) {
  return (
    <SceneFrame>
      {(overlay) => (
        <Canvas camera={{ position: [0, 6.5, 6.5], fov: 45 }} dpr={[1, 2]}>
          <ambientLight intensity={0.7} />
          <directionalLight position={[4, 8, 5]} intensity={1.2} />
          <Field {...props} overlay={overlay} />
          <OrbitControls enablePan={false} minDistance={4} maxDistance={16} />
        </Canvas>
      )}
    </SceneFrame>
  );
}
