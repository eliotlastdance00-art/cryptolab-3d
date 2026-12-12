import type { RefObject } from 'react';
import { Canvas } from '@react-three/fiber';
import { Html, Line, OrbitControls } from '@react-three/drei';
import type { ValidatedBlock } from '@application/index';
import { SceneFrame } from './SceneFrame';

export interface ChainSceneProps {
  readonly blocks: readonly ValidatedBlock[];
  readonly selected: number;
  readonly onSelect: (index: number) => void;
}

const GAP = 2.3;
const OK = '#5eead4';
const BAD = '#f87171';

function Chain({
  blocks,
  selected,
  onSelect,
  overlay,
}: ChainSceneProps & { overlay: RefObject<HTMLDivElement> }) {
  const x = (i: number) => (i - (blocks.length - 1) / 2) * GAP;
  return (
    <group>
      {blocks.slice(1).map((b) => (
        <Line
          key={`link-${b.index}`}
          points={[
            [x(b.index - 1) + 0.6, 0, 0],
            [x(b.index) - 0.6, 0, 0],
          ]}
          color={b.linked ? OK : BAD}
          lineWidth={b.linked ? 3 : 2}
          dashed={!b.linked}
          dashSize={0.12}
          gapSize={0.08}
        />
      ))}
      {blocks.map((b) => {
        const color = b.valid ? OK : BAD;
        return (
          <group key={b.index} position={[x(b.index), 0, 0]}>
            <mesh
              onClick={(e) => {
                e.stopPropagation();
                onSelect(b.index);
              }}
              scale={b.index === selected ? 1.12 : 1}
            >
              <boxGeometry args={[1.1, 1.1, 1.1]} />
              <meshStandardMaterial
                color={color}
                emissive={color}
                emissiveIntensity={0.25}
                roughness={0.35}
                transparent
                opacity={0.9}
              />
            </mesh>
            <Html position={[0, -1.35, 0]} center portal={overlay} zIndexRange={[10, 0]}>
              <div className={`tree-label ${b.valid ? 'is-path' : 'is-changed'}`}>
                <strong>#{b.index}</strong>
                <span>nonce {b.nonce}</span>
                <code>{b.hash.slice(0, 8)}…</code>
                <span>{b.valid ? '✓' : b.meetsDifficulty ? '✗ baglanyşyk' : '✗ PoW'}</span>
              </div>
            </Html>
          </group>
        );
      })}
    </group>
  );
}

export default function ChainScene(props: ChainSceneProps) {
  return (
    <SceneFrame>
      {(overlay) => (
        <Canvas camera={{ position: [0, 2.6, 8.5], fov: 45 }} dpr={[1, 2]}>
          <ambientLight intensity={0.7} />
          <directionalLight position={[4, 8, 5]} intensity={1.2} />
          <Chain {...props} overlay={overlay} />
          <OrbitControls enablePan={false} minDistance={5} maxDistance={16} />
        </Canvas>
      )}
    </SceneFrame>
  );
}
