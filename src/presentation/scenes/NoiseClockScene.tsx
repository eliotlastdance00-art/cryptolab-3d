import type { RefObject } from 'react';
import { Canvas } from '@react-three/fiber';
import { Html, Line, OrbitControls } from '@react-three/drei';
import { SceneFrame } from './SceneFrame';

export interface NoiseClockSceneProps {
  readonly q: number;
  /** Decrypted value v − ⟨u, s⟩; undefined before the first message. */
  readonly d: number | undefined;
  /** The bit that was sent, to draw the noise from its ideal position. */
  readonly sent: 0 | 1 | undefined;
}

const R = 2.4;
export const ZONE_COLORS = { zero: '#20b2a0', one: '#d9822b' } as const;

/** ℤq on a clock (as in lab 1). Values near 0 decrypt to 0, near ⌊q/2⌋ to 1. */
function angle(value: number, q: number) {
  return Math.PI / 2 - (value / q) * Math.PI * 2;
}
function onClock(value: number, q: number, r = R): [number, number, number] {
  const a = angle(value, q);
  return [Math.cos(a) * r, Math.sin(a) * r, 0];
}

function Clock({
  q,
  d,
  sent,
  overlay,
}: NoiseClockSceneProps & { overlay: RefObject<HTMLDivElement> }) {
  const half = Math.floor(q / 2);
  const zone = (v: number) => {
    const toZero = Math.min(v, q - v);
    const toHalf = Math.abs(v - half);
    return toHalf < toZero ? 'one' : 'zero';
  };
  const ideal = sent === undefined ? undefined : sent * half;
  // Short way round from the ideal position to d.
  const arc =
    d !== undefined && ideal !== undefined
      ? (() => {
          let delta = (((d - ideal) % q) + q) % q;
          if (delta > q / 2) delta -= q;
          const steps = Math.max(2, Math.abs(delta) * 3);
          return Array.from({ length: steps + 1 }, (_, i) =>
            onClock(ideal + (delta * i) / steps, q, R + 0.35),
          );
        })()
      : undefined;

  return (
    <group>
      {Array.from({ length: q }, (_, v) => (
        <mesh key={v} position={onClock(v, q)}>
          <sphereGeometry args={[v === 0 || v === half ? 0.09 : 0.055, 12, 12]} />
          <meshStandardMaterial color={ZONE_COLORS[zone(v)]} transparent opacity={0.85} />
        </mesh>
      ))}
      <Html position={onClock(0, q, R + 0.55)} center portal={overlay} zIndexRange={[10, 0]}>
        <span className="point-label" style={{ color: ZONE_COLORS.zero }}>
          0 → bit 0
        </span>
      </Html>
      <Html position={onClock(half, q, R + 0.55)} center portal={overlay} zIndexRange={[10, 0]}>
        <span className="point-label" style={{ color: ZONE_COLORS.one }}>
          {half} → bit 1
        </span>
      </Html>
      {arc && <Line points={arc} color="#fbbf24" lineWidth={3} />}
      {d !== undefined && (
        <>
          <Line points={[[0, 0, 0], onClock(d, q, R - 0.15)]} color="#e6e9f2" lineWidth={2} />
          <mesh position={onClock(d, q)}>
            <sphereGeometry args={[0.16, 20, 20]} />
            <meshStandardMaterial color="#fbbf24" emissive="#fbbf24" emissiveIntensity={0.6} />
          </mesh>
          <Html position={onClock(d, q, R - 0.6)} center portal={overlay} zIndexRange={[10, 0]}>
            <span className="point-label" style={{ color: '#fbbf24' }} data-testid="clock-d">
              d = {d}
            </span>
          </Html>
        </>
      )}
    </group>
  );
}

export default function NoiseClockScene(props: NoiseClockSceneProps) {
  return (
    <SceneFrame>
      {(overlay) => (
        <Canvas camera={{ position: [0, -1.2, 8.6], fov: 45 }} dpr={[1, 2]}>
          <ambientLight intensity={0.85} />
          <directionalLight position={[3, 5, 6]} intensity={1} />
          <Clock {...props} overlay={overlay} />
          <OrbitControls enablePan={false} minDistance={4} maxDistance={14} />
        </Canvas>
      )}
    </SceneFrame>
  );
}
