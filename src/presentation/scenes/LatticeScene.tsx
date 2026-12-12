import { useLayoutEffect, useMemo, useRef, type RefObject } from 'react';
import { Canvas } from '@react-three/fiber';
import { Html, Line, OrbitControls } from '@react-three/drei';
import { Object3D, type InstancedMesh } from 'three';
import type { Basis3, CvpView, Vec3 } from '@application/index';
import { SceneFrame } from './SceneFrame';

export interface LatticeSceneProps {
  readonly points: readonly Vec3[];
  readonly basis: Basis3;
  readonly cvp: CvpView | null;
}

const S = 0.4;
const MAX_POINTS = 2000;
export const BASIS_COLORS = ['#5eead4', '#818cf8', '#f472b6'] as const;
const at = (v: Vec3): [number, number, number] => [v[0] * S, v[2] * S, -v[1] * S];

function Lattice({
  points,
  basis,
  cvp,
  overlay,
}: LatticeSceneProps & { overlay: RefObject<HTMLDivElement> }) {
  const mesh = useRef<InstancedMesh>(null);
  const dummy = useMemo(() => new Object3D(), []);

  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const shown = points.slice(0, MAX_POINTS);
    shown.forEach((p, i) => {
      dummy.position.set(...at(p));
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    });
    m.count = shown.length;
    m.instanceMatrix.needsUpdate = true;
  }, [points, dummy]);

  // Fundamental parallelepiped: the 12 edges spanned by b₁, b₂, b₃.
  const edges = useMemo(() => {
    const [a, b, c] = basis;
    const corner = (i: number, j: number, k: number): Vec3 => [
      i * a[0] + j * b[0] + k * c[0],
      i * a[1] + j * b[1] + k * c[1],
      i * a[2] + j * b[2] + k * c[2],
    ];
    const list: [Vec3, Vec3][] = [];
    for (const [i, j, k] of [
      [0, 0, 0],
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
      [1, 1, 0],
      [1, 0, 1],
      [0, 1, 1],
      [1, 1, 1],
    ] as const) {
      if (i === 0) list.push([corner(i, j, k), corner(1, j, k)]);
      if (j === 0) list.push([corner(i, j, k), corner(i, 1, k)]);
      if (k === 0) list.push([corner(i, j, k), corner(i, j, 1)]);
    }
    return list;
  }, [basis]);

  return (
    <group>
      <instancedMesh ref={mesh} args={[undefined, undefined, MAX_POINTS]}>
        <sphereGeometry args={[0.045, 10, 10]} />
        <meshStandardMaterial color="#94a3b8" />
      </instancedMesh>
      <mesh>
        <sphereGeometry args={[0.08, 16, 16]} />
        <meshStandardMaterial color="#e6e9f2" />
      </mesh>
      {edges.map(([p, q], i) => (
        <Line
          key={i}
          points={[at(p), at(q)]}
          color="#64748b"
          lineWidth={1}
          transparent
          opacity={0.6}
        />
      ))}
      {basis.map((v, i) => {
        const color = BASIS_COLORS[i] ?? '#e6e9f2';
        return (
          <group key={i}>
            <Line points={[[0, 0, 0], at(v)]} color={color} lineWidth={3} />
            <mesh position={at(v)}>
              <sphereGeometry args={[0.09, 16, 16]} />
              <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.4} />
            </mesh>
            <Html position={at(v)} portal={overlay} zIndexRange={[10, 0]}>
              <span className="point-label" style={{ color }}>
                b{['₁', '₂', '₃'][i]}
              </span>
            </Html>
          </group>
        );
      })}
      {cvp && (
        <>
          <mesh position={at(cvp.target)}>
            <sphereGeometry args={[0.1, 16, 16]} />
            <meshStandardMaterial color="#fbbf24" emissive="#fbbf24" emissiveIntensity={0.5} />
          </mesh>
          <Html position={at(cvp.target)} portal={overlay} zIndexRange={[10, 0]}>
            <span className="point-label" style={{ color: '#fbbf24' }}>
              nyşana
            </span>
          </Html>
          <Line
            points={[at(cvp.target), at(cvp.babai.point)]}
            color={cvp.correct ? '#86efac' : '#f87171'}
            lineWidth={2.5}
          />
          <mesh position={at(cvp.babai.point)}>
            <torusGeometry args={[0.16, 0.03, 8, 32]} />
            <meshStandardMaterial color={cvp.correct ? '#86efac' : '#f87171'} />
          </mesh>
          {!cvp.correct && (
            <>
              <Line
                points={[at(cvp.target), at(cvp.closest.point)]}
                color="#e6e9f2"
                lineWidth={1.5}
                dashed
                dashSize={0.08}
                gapSize={0.06}
              />
              <mesh position={at(cvp.closest.point)}>
                <torusGeometry args={[0.16, 0.03, 8, 32]} />
                <meshStandardMaterial color="#e6e9f2" />
              </mesh>
            </>
          )}
        </>
      )}
    </group>
  );
}

export default function LatticeScene(props: LatticeSceneProps) {
  return (
    <SceneFrame>
      {(overlay) => (
        <Canvas camera={{ position: [4.2, 3.4, 5.6], fov: 45 }} dpr={[1, 2]}>
          <ambientLight intensity={0.8} />
          <directionalLight position={[4, 8, 5]} intensity={1} />
          <Lattice {...props} overlay={overlay} />
          <OrbitControls
            enablePan={false}
            minDistance={3}
            maxDistance={30}
            autoRotate
            autoRotateSpeed={0.4}
          />
        </Canvas>
      )}
    </SceneFrame>
  );
}
