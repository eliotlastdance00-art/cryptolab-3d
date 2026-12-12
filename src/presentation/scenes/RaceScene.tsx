import { useRef, type RefObject } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html, Line, OrbitControls } from '@react-three/drei';
import type { Group } from 'three';
import type { Miner, RaceOutcome } from '@application/index';
import { SceneFrame } from './SceneFrame';

export interface RaceSceneProps {
  readonly blocks: readonly Miner[];
  readonly z: number;
  readonly outcome: RaceOutcome;
}

const STEP = 0.95;
const LANE = 0.85;
const SIZE = 0.68;
export const RACE_COLORS = { honest: '#5eead4', attacker: '#fb923c', orphan: '#64748b' } as const;

/** A block that grows in when it is mined. */
function Block({ x, y, color, dim }: { x: number; y: number; color: string; dim: boolean }) {
  const ref = useRef<Group>(null);
  useFrame((_, dt) => {
    const g = ref.current;
    if (g && g.scale.x < 1) g.scale.setScalar(Math.min(1, g.scale.x + dt * 5));
  });
  return (
    <group ref={ref} position={[x, y, 0]} scale={0.01}>
      <mesh>
        <boxGeometry args={[SIZE, SIZE, SIZE]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={dim ? 0 : 0.3}
          roughness={0.4}
          transparent
          opacity={dim ? 0.55 : 0.92}
        />
      </mesh>
    </group>
  );
}

function Lane({ count, y, color, dim }: { count: number; y: number; color: string; dim: boolean }) {
  const xs = Array.from({ length: count }, (_, i) => (i + 1) * STEP);
  return (
    <>
      <Line
        points={[[0, 0, 0], ...xs.map((x) => [x, y, 0] as [number, number, number])]}
        color={dim ? RACE_COLORS.orphan : color}
        lineWidth={2}
        transparent
        opacity={0.7}
      />
      {xs.map((x) => (
        <Block key={x} x={x} y={y} color={dim ? RACE_COLORS.orphan : color} dim={dim} />
      ))}
    </>
  );
}

function Race({
  blocks,
  z,
  outcome,
  overlay,
}: RaceSceneProps & { overlay: RefObject<HTMLDivElement> }) {
  const honest = blocks.filter((b) => b === 'honest').length;
  const attacker = blocks.length - honest;
  const extent = Math.max(honest, attacker, z) + 1;
  const scale = Math.min(1, 10 / (extent * STEP + 1));
  const label = (x: number, y: number, text: string, color: string, testId?: string) => (
    <Html position={[x, y, 0]} center portal={overlay} zIndexRange={[10, 0]}>
      <span className="point-label" style={{ color }} data-testid={testId}>
        {text}
      </span>
    </Html>
  );

  return (
    <group scale={scale} position={[(-extent * STEP * scale) / 2, 0, 0]}>
      <mesh>
        <boxGeometry args={[SIZE, SIZE, SIZE]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.5} />
      </mesh>
      {label(0, -0.75, 'aýrylyş', '#94a3b8')}
      <Lane count={honest} y={LANE} color={RACE_COLORS.honest} dim={outcome === 'attacker-wins'} />
      <Lane
        count={attacker}
        y={-LANE}
        color={RACE_COLORS.attacker}
        dim={outcome === 'honest-wins'}
      />
      {z > 0 && (
        <>
          <Line
            points={[
              [z * STEP + STEP / 2, LANE + 0.7, 0],
              [z * STEP + STEP / 2, -LANE - 0.7, 0],
            ]}
            color="#e6e9f2"
            lineWidth={1.5}
            dashed
            dashSize={0.1}
            gapSize={0.08}
          />
          {label(z * STEP + STEP / 2, LANE + 1, `z = ${z}: haryt iberilýär`, '#e6e9f2')}
        </>
      )}
      {label(
        (honest + 1) * STEP + 0.35,
        LANE,
        `dogruçyl: ${honest}`,
        RACE_COLORS.honest,
        'honest-label',
      )}
      {label(
        (attacker + 1) * STEP + 0.35,
        -LANE,
        `hüjümçi: ${attacker}`,
        RACE_COLORS.attacker,
        'attacker-label',
      )}
    </group>
  );
}

export default function RaceScene(props: RaceSceneProps) {
  return (
    <SceneFrame>
      {(overlay) => (
        <Canvas camera={{ position: [0, 1.2, 9], fov: 45 }} dpr={[1, 2]}>
          <ambientLight intensity={0.7} />
          <directionalLight position={[4, 8, 5]} intensity={1.1} />
          <Race {...props} overlay={overlay} />
          <OrbitControls enablePan={false} minDistance={5} maxDistance={16} />
        </Canvas>
      )}
    </SceneFrame>
  );
}
