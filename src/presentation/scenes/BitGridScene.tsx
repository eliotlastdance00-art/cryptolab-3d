import { useLayoutEffect, useMemo, useRef, type RefObject } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import { Color, Object3D, type InstancedMesh } from 'three';
import { SceneFrame } from './SceneFrame';

export interface BitGridSceneProps {
  /** 256 bits shown as a 16×16 grid; two rows per 32-bit word a…h. */
  readonly bits: readonly (0 | 1)[];
  /** Bits that differ from the other message: highlighted. */
  readonly changed: readonly boolean[];
}

const SIDE = 16;
const GAP = 0.36;
const COLORS = {
  one: new Color('#5eead4'),
  zero: new Color('#1e293b'),
  changedOne: new Color('#fb923c'),
  changedZero: new Color('#9a3412'),
};
const HEIGHT = { one: 0.4, zero: 0.06 };
const WORDS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

const cellX = (i: number) => ((i % SIDE) - (SIDE - 1) / 2) * GAP;
const cellZ = (i: number) => (Math.floor(i / SIDE) - (SIDE - 1) / 2) * GAP;

function Grid({
  bits,
  changed,
  overlay,
}: BitGridSceneProps & { overlay: RefObject<HTMLDivElement> }) {
  const mesh = useRef<InstancedMesh>(null);
  const dummy = useMemo(() => new Object3D(), []);
  const heights = useRef(new Float32Array(SIDE * SIDE).fill(HEIGHT.zero));

  // Colours change only when the data changes.
  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    for (let i = 0; i < SIDE * SIDE; i++) {
      const one = bits[i] === 1;
      const diff = changed[i] === true;
      m.setColorAt(
        i,
        diff ? (one ? COLORS.changedOne : COLORS.changedZero) : one ? COLORS.one : COLORS.zero,
      );
    }
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [bits, changed]);

  // Heights glide towards their target every frame.
  useFrame((_, dt) => {
    const m = mesh.current;
    if (!m) return;
    const k = Math.min(1, dt * 10);
    for (let i = 0; i < SIDE * SIDE; i++) {
      const target = bits[i] === 1 ? HEIGHT.one : HEIGHT.zero;
      const current = heights.current[i] ?? HEIGHT.zero;
      const h = current + (target - current) * k;
      heights.current[i] = h;
      dummy.position.set(cellX(i), h / 2, cellZ(i));
      dummy.scale.set(1, h, 1);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <instancedMesh ref={mesh} args={[undefined, undefined, SIDE * SIDE]}>
        <boxGeometry args={[0.28, 1, 0.28]} />
        <meshStandardMaterial roughness={0.35} metalness={0.15} />
      </instancedMesh>
      {WORDS.map((w, i) => (
        <Html
          key={w}
          position={[cellX(0) - 0.45, 0, cellZ(i * 2 * SIDE) + GAP / 2]}
          center
          portal={overlay}
        >
          <span className="clock-label">{w}</span>
        </Html>
      ))}
    </group>
  );
}

export default function BitGridScene(props: BitGridSceneProps) {
  return (
    <SceneFrame>
      {(overlay) => (
        <Canvas camera={{ position: [0, 7.5, 6.5], fov: 45 }} dpr={[1, 2]}>
          <ambientLight intensity={0.55} />
          <directionalLight position={[4, 8, 3]} intensity={1.4} />
          <pointLight position={[-4, 3, -4]} intensity={20} color="#818cf8" />
          <Grid {...props} overlay={overlay} />
          <OrbitControls enablePan={false} minDistance={4} maxDistance={14} />
        </Canvas>
      )}
    </SceneFrame>
  );
}
