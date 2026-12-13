import type { RefObject } from 'react';
import { Canvas } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import type { InspectedField } from '@application/index';
import { fieldColor } from './fieldColors';
import { SceneFrame } from './SceneFrame';

export interface HeaderSceneProps {
  readonly fields: readonly InspectedField[];
  readonly active: string | null;
  readonly onActive: (key: string | null) => void;
}

const PER_ROW = 16;
const STEP = 0.42;
const SIZE = 0.36;

/** Byte i of the header sits at row ⌊i/16⌋, column i mod 16. */
const position = (i: number): [number, number, number] => [
  ((i % PER_ROW) - (PER_ROW - 1) / 2) * STEP,
  -(Math.floor(i / PER_ROW) - 2) * STEP,
  0,
];

function Bytes({
  fields,
  active,
  onActive,
  overlay,
}: HeaderSceneProps & { overlay: RefObject<HTMLDivElement> }) {
  return (
    <group>
      {fields.map((f, fi) => {
        const on = active === f.key;
        const color = fieldColor(fi);
        const [lx, ly] = position(f.start);
        return (
          <group key={f.key}>
            {Array.from({ length: f.end - f.start }, (_, j) => (
              <mesh
                key={j}
                position={position(f.start + j)}
                scale={on ? [1, 1, 2.4] : [1, 1, 1]}
                onPointerOver={(e) => {
                  e.stopPropagation();
                  onActive(f.key);
                }}
                onPointerOut={() => onActive(null)}
              >
                <boxGeometry args={[SIZE, SIZE, SIZE]} />
                <meshStandardMaterial
                  color={color}
                  emissive={color}
                  emissiveIntensity={on ? 0.6 : 0.12}
                  transparent
                  opacity={active && !on ? 0.35 : 0.95}
                />
              </mesh>
            ))}
            {/* Field number: identifies the field without relying on colour. */}
            <Html position={[lx - 0.05, ly + 0.3, 0.3]} portal={overlay} zIndexRange={[10, 0]}>
              <div className={on ? 'header-tag is-active' : 'header-tag'}>
                {fi + 1}
                {on && <span> {f.label}</span>}
              </div>
            </Html>
          </group>
        );
      })}
    </group>
  );
}

export default function HeaderScene(props: HeaderSceneProps) {
  return (
    <SceneFrame>
      {(overlay) => (
        <Canvas camera={{ position: [0, -1.2, 7.5], fov: 45 }} dpr={[1, 2]}>
          <ambientLight intensity={0.7} />
          <directionalLight position={[3, 5, 6]} intensity={1.1} />
          <Bytes {...props} overlay={overlay} />
          <OrbitControls enablePan={false} minDistance={4} maxDistance={14} />
        </Canvas>
      )}
    </SceneFrame>
  );
}
