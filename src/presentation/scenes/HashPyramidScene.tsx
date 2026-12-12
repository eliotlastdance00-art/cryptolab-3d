import { useLayoutEffect, useMemo, useRef, type RefObject } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import { Color, Object3D, type InstancedMesh, type Mesh } from 'three';
import type { Dart } from '@application/index';
import { SceneFrame } from './SceneFrame';

export interface HashPyramidSceneProps {
  /** Target: hashes need at least this many leading zero bits. */
  readonly bits: number;
  readonly darts: readonly Dart[];
  readonly found: boolean;
}

const MAX_LEVEL_GAP = 0.32;
const MAX_HEIGHT = 4.2;
const BASE_RADIUS = 3.1;
const MAX_INSTANCES = 600;
const COLORS = {
  dart: new Color('#94a3b8'),
  near: new Color('#818cf8'),
  hit: new Color('#86efac'),
};

/** Each level is a ring; level z holds hashes with exactly z leading zero bits. */
function levelRadius(level: number, top: number) {
  return BASE_RADIUS * (1 - level / (top + 2)) + 0.15;
}

function Pyramid({
  bits,
  darts,
  found,
  overlay,
}: HashPyramidSceneProps & { overlay: RefObject<HTMLDivElement> }) {
  const mesh = useRef<InstancedMesh>(null);
  const glow = useRef<Mesh>(null);
  const dummy = useMemo(() => new Object3D(), []);
  const top = bits;
  /** Hard targets get more rings, so squeeze them to keep the pyramid in frame. */
  const gap = Math.min(MAX_LEVEL_GAP, MAX_HEIGHT / Math.max(top, 1));

  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    darts.forEach((d, i) => {
      const level = Math.min(d.zeroBits, top);
      const r = levelRadius(level, top);
      const a = d.angle * Math.PI * 2;
      dummy.position.set(Math.cos(a) * r, level * gap, Math.sin(a) * r);
      const s = d.zeroBits >= top ? 2.2 : 1;
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
      m.setColorAt(
        i,
        d.zeroBits >= top ? COLORS.hit : d.zeroBits >= top - 3 ? COLORS.near : COLORS.dart,
      );
    });
    m.count = darts.length;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [darts, top, gap, dummy]);

  useFrame(({ clock }) => {
    if (glow.current) glow.current.scale.setScalar(1 + Math.sin(clock.elapsedTime * 3) * 0.04);
  });

  const levels = Array.from({ length: top + 1 }, (_, i) => i);
  return (
    <group position={[0, -top * gap * 0.5, 0]}>
      {levels.map((level) => (
        <mesh key={level} position={[0, level * gap, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[levelRadius(level, top), level === top ? 0.04 : 0.012, 8, 96]} />
          <meshStandardMaterial
            color={level === top ? (found ? '#86efac' : '#5eead4') : '#334155'}
            emissive={level === top ? (found ? '#86efac' : '#5eead4') : '#000000'}
            emissiveIntensity={level === top ? 0.8 : 0}
          />
        </mesh>
      ))}
      <mesh ref={glow} position={[0, top * gap, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[levelRadius(top, top), 0.1, 8, 96]} />
        <meshBasicMaterial color={found ? '#86efac' : '#5eead4'} transparent opacity={0.18} />
      </mesh>
      <instancedMesh ref={mesh} args={[undefined, undefined, MAX_INSTANCES]}>
        <sphereGeometry args={[0.035, 8, 8]} />
        <meshStandardMaterial />
      </instancedMesh>
      <Html
        position={[levelRadius(top, top) + 0.25, top * gap, 0]}
        portal={overlay}
        zIndexRange={[10, 0]}
      >
        <span className="point-label" style={{ color: '#5eead4' }}>
          nyşana: {bits} nol bit
        </span>
      </Html>
      <Html position={[BASE_RADIUS + 0.3, 0, 0]} portal={overlay} zIndexRange={[10, 0]}>
        <span className="point-label" style={{ color: '#94a3b8' }}>
          0 nol bit
        </span>
      </Html>
    </group>
  );
}

export default function HashPyramidScene(props: HashPyramidSceneProps) {
  return (
    <SceneFrame>
      {(overlay) => (
        <Canvas camera={{ position: [0, 3.2, 7.5], fov: 45 }} dpr={[1, 2]}>
          <ambientLight intensity={0.7} />
          <directionalLight position={[4, 8, 5]} intensity={1.1} />
          <Pyramid {...props} overlay={overlay} />
          <OrbitControls
            enablePan={false}
            minDistance={4}
            maxDistance={16}
            autoRotate
            autoRotateSpeed={0.6}
          />
        </Canvas>
      )}
    </SceneFrame>
  );
}
