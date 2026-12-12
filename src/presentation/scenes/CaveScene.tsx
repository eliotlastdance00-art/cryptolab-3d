import { useEffect, useRef, type RefObject } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import { Color, type Mesh, type MeshStandardMaterial } from 'three';
import type { CaveRound, Side } from '@application/index';
import { SceneFrame } from './SceneFrame';

export interface CaveSceneProps {
  /** The round to animate; undefined shows Peggy waiting at the entrance. */
  readonly round: CaveRound | undefined;
  /** Changes on every new round so the animation restarts. */
  readonly roundIndex: number;
  /** Hide Peggy while she is inside, as Victor would see it. */
  readonly victorView: boolean;
}

const R = 2.2;
const CORRIDOR = 1.3;
const DURATION = 3.2;
const NEAR_DOOR = 0.88;
const COLORS = {
  peggy: new Color('#c4b5fd'),
  caught: new Color('#f87171'),
  glow: new Color('#7c3aed'),
  door: '#818cf8',
};

/** Point on branch `side` at fraction f from the entrance (0) to the door (1). */
function onBranch(side: Side, f: number): [number, number, number] {
  const theta = Math.PI / 2 + (side === 'A' ? 1 : -1) * f * Math.PI;
  return [R * Math.cos(theta), 0, R * Math.sin(theta)];
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * Math.min(1, Math.max(0, t));
const other = (s: Side): Side => (s === 'A' ? 'B' : 'A');

/** Where Peggy is at progress p ∈ [0, 1] of a round, and whether she is inside the ring. */
function peggyAt(round: CaveRound, p: number): { pos: [number, number, number]; inside: boolean } {
  if (p < 0.15) return { pos: [0, 0, lerp(R + CORRIDOR, R, p / 0.15)], inside: false };
  if (p < 0.45)
    return { pos: onBranch(round.entered, lerp(0, NEAR_DOOR, (p - 0.15) / 0.3)), inside: true };
  if (p < 0.6 || !round.passed) return { pos: onBranch(round.entered, NEAR_DOOR), inside: true };
  const t = (p - 0.6) / 0.4;
  if (round.challenge === round.entered) {
    if (t < 0.75)
      return { pos: onBranch(round.entered, lerp(NEAR_DOOR, 0, t / 0.75)), inside: true };
    return { pos: [0, 0, lerp(R, R + CORRIDOR, (t - 0.75) / 0.25)], inside: false };
  }
  // Through the magic door and back along the other branch.
  if (t < 0.15) return { pos: onBranch(round.entered, lerp(NEAR_DOOR, 1, t / 0.15)), inside: true };
  if (t < 0.8)
    return { pos: onBranch(other(round.entered), lerp(1, 0, (t - 0.15) / 0.65)), inside: true };
  return { pos: [0, 0, lerp(R, R + CORRIDOR, (t - 0.8) / 0.2)], inside: false };
}

function Cave({
  round,
  roundIndex,
  victorView,
  overlay,
}: CaveSceneProps & { overlay: RefObject<HTMLDivElement> }) {
  const peggy = useRef<Mesh>(null);
  const door = useRef<MeshStandardMaterial>(null);
  const call = useRef<HTMLSpanElement>(null);
  const start = useRef<number | null>(null);

  useEffect(() => {
    start.current = null;
  }, [roundIndex]);

  useFrame(({ clock }) => {
    const mesh = peggy.current;
    if (!mesh) return;
    if (!round) {
      mesh.position.set(0, 0, R + CORRIDOR);
      mesh.visible = true;
      if (call.current) call.current.style.visibility = 'hidden';
      return;
    }
    start.current ??= clock.elapsedTime;
    const p = Math.min(1, (clock.elapsedTime - start.current) / DURATION);
    const { pos, inside } = peggyAt(round, p);
    const caught = !round.passed && p >= 0.6;
    mesh.position.set(pos[0] + (caught ? Math.sin(clock.elapsedTime * 30) * 0.03 : 0), 0, pos[2]);
    mesh.visible = !(victorView && inside);
    const material = mesh.material as MeshStandardMaterial;
    material.color.copy(caught ? COLORS.caught : COLORS.peggy);
    material.emissive.copy(caught ? COLORS.caught : COLORS.glow);
    if (door.current) door.current.opacity = round.usedDoor && p > 0.6 && p < 0.8 ? 0.15 : 0.9;
    if (call.current) call.current.style.visibility = p >= 0.45 ? 'visible' : 'hidden';
  });

  const label = (pos: [number, number, number], text: string, color: string) => (
    <Html position={pos} center portal={overlay} zIndexRange={[10, 0]}>
      <span className="point-label" style={{ color }}>
        {text}
      </span>
    </Html>
  );

  return (
    // Centre the ring plus the entrance corridor in view.
    <group position={[0, 0, -(CORRIDOR + 0.6) / 2]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[R, 0.42, 16, 120]} />
        <meshStandardMaterial
          color="#475569"
          transparent
          opacity={0.28}
          roughness={0.9}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[0, 0, R + CORRIDOR / 2]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.42, 0.42, CORRIDOR, 16, 1, true]} />
        <meshStandardMaterial color="#475569" transparent opacity={0.28} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0, -R]}>
        <boxGeometry args={[0.1, 0.84, 0.84]} />
        <meshStandardMaterial
          ref={door}
          color={COLORS.door}
          emissive={COLORS.door}
          emissiveIntensity={0.5}
          transparent
          opacity={0.9}
        />
      </mesh>
      <mesh ref={peggy} position={[0, 0, R + CORRIDOR]}>
        <sphereGeometry args={[0.2, 24, 24]} />
        <meshStandardMaterial color={COLORS.peggy} emissive="#7c3aed" emissiveIntensity={0.35} />
      </mesh>
      <mesh position={[0, 0, R + CORRIDOR + 0.6]}>
        <coneGeometry args={[0.18, 0.5, 16]} />
        <meshStandardMaterial color="#fbbf24" />
      </mesh>
      {label([-R - 0.8, 0, 0], 'A', '#e6e9f2')}
      {label([R + 0.8, 0, 0], 'B', '#e6e9f2')}
      {label([0, 0.75, -R], 'jadyly gapy', '#a5b4fc')}
      {label([0.75, 0, R + CORRIDOR + 0.6], 'Victor', '#fbbf24')}
      <Html position={[0, 0.7, R + CORRIDOR + 0.6]} center portal={overlay} zIndexRange={[10, 0]}>
        <span
          ref={call}
          className="point-label"
          style={{ color: '#fbbf24', visibility: 'hidden' }}
          data-testid="victor-call"
        >
          {round ? `«${round.challenge} tarapdan çyk!»` : ''}
        </span>
      </Html>
    </group>
  );
}

export default function CaveScene(props: CaveSceneProps) {
  return (
    <SceneFrame>
      {(overlay) => (
        <Canvas camera={{ position: [0, 6.2, 6.8], fov: 45 }} dpr={[1, 2]}>
          <ambientLight intensity={0.75} />
          <directionalLight position={[3, 8, 5]} intensity={1.1} />
          <Cave {...props} overlay={overlay} />
          <OrbitControls enablePan={false} minDistance={4} maxDistance={14} />
        </Canvas>
      )}
    </SceneFrame>
  );
}
