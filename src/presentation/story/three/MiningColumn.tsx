import { useEffect, useMemo, useRef, type MutableRefObject, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { Color, Object3D, Vector3, type InstancedMesh, type Mesh } from 'three';
import type { MiningFeed } from '../useGenesisMining';
import { BLOCK_CENTER } from './HeaderBlock';
import { STORY_COLORS } from './glyphs';

/**
 * The number line of hashes, drawn vertically. Height = how many leading zero
 * bits a hash has (top: none, bottom: 48), so the difficulty-1 target is a
 * ring at 32 bits and a valid hash is one that falls through it.
 */
const BASE = 0.25;
const HEIGHT = 3.6;
const MAX_BITS = 48;
const TARGET_BITS = 32;
const POOL = 140;
const FLIGHT = 0.7;
const COLUMN = new Vector3(2.55, 0, -0.2);
const heightOf = (bits: number) => BASE + HEIGHT * (1 - Math.min(bits, MAX_BITS) / MAX_BITS);
const FROM = BLOCK_CENTER.clone().add(new Vector3(2.05, 0, 0));

interface Dart {
  bits: number;
  born: number;
  alive: boolean;
  /** Where around the column it lands, so a stream of equal hashes reads as a swarm. */
  angle: number;
}

interface Props {
  readonly feed: MutableRefObject<MiningFeed>;
  readonly visible: boolean;
  readonly found: boolean;
  readonly motion: boolean;
  readonly overlay: RefObject<HTMLDivElement>;
  readonly targetLabel: string;
}

export function MiningColumn({ feed, visible, found, motion, overlay, targetLabel }: Props) {
  const darts = useRef<Dart[]>(
    Array.from({ length: POOL }, () => ({ bits: 0, born: 0, alive: false, angle: 0 })),
  );
  const mesh = useRef<InstancedMesh>(null);
  const winner = useRef<Mesh>(null);
  const ring = useRef<Mesh>(null);
  const cursor = useRef(0);
  const spawnClock = useRef(0);
  const dummy = useMemo(() => new Object3D(), []);
  const teal = useMemo(() => new Color(STORY_COLORS.data), []);
  const pink = useMemo(() => new Color(STORY_COLORS.miss), []);
  const amber = useMemo(() => new Color(STORY_COLORS.genesis), []);

  useEffect(() => {
    // Hide every instance until it is spawned.
    const m = mesh.current;
    if (!m) return;
    dummy.scale.setScalar(0);
    dummy.updateMatrix();
    for (let i = 0; i < POOL; i++) m.setMatrixAt(i, dummy.matrix);
    m.instanceMatrix.needsUpdate = true;
  }, [dummy]);

  useFrame((state, delta) => {
    const m = mesh.current;
    if (!m) return;
    const now = state.clock.elapsedTime;
    // Spawn at most ~45 darts a second from the live feed: a readable stream, not a blur.
    spawnClock.current += delta;
    const f = feed.current;
    while (f.queue.length > 0 && spawnClock.current > 1 / 45) {
      spawnClock.current -= 1 / 45;
      const d = darts.current[cursor.current];
      const bits = f.queue.shift();
      if (!d || bits === undefined) break;
      d.bits = bits;
      d.born = now;
      d.alive = true;
      d.angle = (cursor.current * 2.399963) % (Math.PI * 2); // golden angle: even spread
      cursor.current = (cursor.current + 1) % POOL;
    }
    if (f.queue.length === 0) spawnClock.current = Math.min(spawnClock.current, 1 / 45);

    darts.current.forEach((d, i) => {
      if (!d.alive) return;
      const age = (now - d.born) / (motion ? FLIGHT : 0.01);
      const end = new Vector3(
        COLUMN.x + Math.cos(d.angle) * 0.22,
        heightOf(d.bits) + Math.sin(d.angle * 3) * 0.05,
        COLUMN.z + Math.sin(d.angle) * 0.22,
      );
      if (age > 1.6) {
        d.alive = false;
        dummy.scale.setScalar(0);
      } else {
        const k = Math.min(1, age);
        dummy.position.lerpVectors(FROM, end, k);
        dummy.position.y += Math.sin(k * Math.PI) * 0.7; // an arc, like a thrown dart
        dummy.scale.setScalar(age > 1 ? Math.max(0, 1 - (age - 1) / 0.6) * 0.07 : 0.07);
      }
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
      m.setColorAt(i, d.bits >= TARGET_BITS ? amber : d.bits >= 20 ? teal : pink);
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;

    // The winning hash drops through the target ring and stays there.
    if (winner.current) {
      winner.current.visible = found;
      if (found) {
        const t = f.foundAt === null ? 1 : Math.min(1, (performance.now() - f.foundAt) / 900);
        const k = motion ? 1 - (1 - t) ** 3 : 1;
        winner.current.position.set(
          COLUMN.x,
          heightOf(0) + (heightOf(43) - heightOf(0)) * k,
          COLUMN.z,
        );
      }
    }
    if (ring.current) {
      const pulse = found && motion ? 1 + 0.15 * Math.sin(now * 4) : 1;
      ring.current.scale.setScalar(pulse);
    }
  });

  return (
    <group visible={visible}>
      <mesh position={[COLUMN.x, BASE + HEIGHT / 2, COLUMN.z]}>
        <cylinderGeometry args={[0.035, 0.035, HEIGHT, 8]} />
        <meshBasicMaterial color={STORY_COLORS.structure} transparent opacity={0.5} />
      </mesh>
      <mesh
        ref={ring}
        position={[COLUMN.x, heightOf(TARGET_BITS), COLUMN.z]}
        rotation={[Math.PI / 2, 0, 0]}
      >
        <torusGeometry args={[0.42, 0.022, 8, 48]} />
        <meshBasicMaterial color={STORY_COLORS.genesis} toneMapped={false} />
      </mesh>
      {visible && (
        <Html
          position={[COLUMN.x + 0.55, heightOf(TARGET_BITS), COLUMN.z]}
          portal={overlay}
          zIndexRange={[10, 0]}
        >
          <span className="story-tag">{targetLabel}</span>
        </Html>
      )}
      <instancedMesh ref={mesh} args={[undefined, undefined, POOL]}>
        <octahedronGeometry args={[1, 0]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <mesh ref={winner} visible={false}>
        <octahedronGeometry args={[0.16, 0]} />
        <meshBasicMaterial color={STORY_COLORS.genesis} toneMapped={false} />
      </mesh>
    </group>
  );
}
