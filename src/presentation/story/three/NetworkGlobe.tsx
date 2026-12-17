import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { Html } from '@react-three/drei';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Object3D,
  Vector3,
  type Group,
  type InstancedMesh,
  type Mesh,
  type MeshBasicMaterial,
} from 'three';
import { LEARNER_NODE, STORY_NETWORK, type BlockBroadcast } from '@application/index';
import { STORY_COLORS } from './glyphs';

export const GLOBE_CENTER = [0, 2.2, -12] as const;
const RADIUS = 2.4;
/** Nodes, their ledgers, and the near side looking larger. */
export const GLOBE_BOX = { width: 6.4, height: 6.4 } as const;
/** Seconds a block takes to cross one link: slow enough to follow with the eye. */
const HOP_SECONDS = 0.6;
const ACCEPT = new Color('#4ade80');
const REJECT = new Color('#fb7185');
const IDLE = new Color(STORY_COLORS.data).multiplyScalar(0.55);
const OFF = new Color('#334155');
const YOU = new Color(STORY_COLORS.genesis);

const positions = STORY_NETWORK.points.map(([x, y, z]) =>
  new Vector3(x, y, z).multiplyScalar(RADIUS),
);

export interface Broadcast extends BlockBroadcast {
  /** Changes on every send, so the same block can be sent again. */
  readonly id: number;
}

export interface NetworkGlobeProps {
  readonly visible: boolean;
  readonly offline: ReadonlySet<number>;
  readonly broadcast: Broadcast | undefined;
  /** When set, clicking a node switches it off or on. */
  readonly onToggle: ((node: number) => void) | undefined;
  readonly youLabel: string;
  readonly motion: boolean;
  readonly overlay: RefObject<HTMLDivElement>;
}

/**
 * The network with no server: 16 nodes on a globe, each linked to a few
 * neighbours. A sent block crosses one link per beat; each node that gets it
 * turns green (checked, accepted, added to its own copy) or red (checked,
 * rejected, not passed on). Offline nodes go dark and are routed around.
 */
export function NetworkGlobe(props: NetworkGlobeProps) {
  const { broadcast, offline, motion } = props;
  const group = useRef<Group>(null);
  const nodes = useRef<(Mesh | null)[]>([]);
  const ledgers = useRef<(Mesh | null)[]>([]);
  const packets = useRef<InstancedMesh>(null);
  const clock = useRef({ id: -1, start: 0 });

  const edges = useMemo(() => {
    const coords: number[] = [];
    STORY_NETWORK.graph.forEach((peers, i) =>
      peers.forEach((j) => {
        const a = positions[i];
        const b = positions[j];
        if (j > i && a && b) coords.push(a.x, a.y, a.z, b.x, b.y, b.z);
      }),
    );
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(coords), 3));
    return g;
  }, []);
  useEffect(() => () => edges.dispose(), [edges]);

  useFrame((state, delta) => {
    if (group.current && motion) group.current.rotation.y += delta * 0.05;
    const now = state.clock.elapsedTime;
    if (broadcast && clock.current.id !== broadcast.id)
      clock.current = { id: broadcast.id, start: now };
    const elapsed = motion ? now - clock.current.start : Infinity;
    const arrived = new Map<number, boolean>();
    broadcast?.deliveries.forEach((d) => {
      if (elapsed >= d.hop * HOP_SECONDS) arrived.set(d.node, d.accepted);
    });
    const youAccepted = broadcast?.check.ok === true;

    nodes.current.forEach((mesh, n) => {
      if (!mesh) return;
      const material = mesh.material as MeshBasicMaterial;
      const verdict = arrived.get(n);
      const color =
        n === LEARNER_NODE
          ? YOU
          : offline.has(n)
            ? OFF
            : verdict === undefined
              ? IDLE
              : verdict
                ? ACCEPT
                : REJECT;
      material.color.copy(color);
      mesh.scale.setScalar(offline.has(n) ? 0.6 : 1);
      const ledger = ledgers.current[n];
      if (ledger) {
        const grow = n === LEARNER_NODE ? youAccepted : verdict === true;
        const s =
          ledger.scale.x +
          ((grow ? 1 : 0) - ledger.scale.x) * (motion ? Math.min(1, delta * 6) : 1);
        ledger.scale.setScalar(s);
        ledger.visible = s > 0.02;
      }
    });

    const mesh = packets.current;
    if (!mesh) return;
    const o = new Object3D();
    const list = broadcast?.deliveries ?? [];
    for (let i = 0; i < mesh.count; i++) {
      const d = list[i];
      const t = d ? (elapsed - (d.hop - 1) * HOP_SECONDS) / HOP_SECONDS : -1;
      const from = d && positions[d.from];
      const to = d && positions[d.node];
      if (from && to && t >= 0 && t < 1) {
        o.position.lerpVectors(from, to, t);
        o.scale.setScalar(0.07);
      } else o.scale.setScalar(0);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  const click = (n: number) => (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    props.onToggle?.(n);
  };
  const learner = positions[LEARNER_NODE];

  return (
    <group position={GLOBE_CENTER} visible={props.visible}>
      <group ref={group}>
        <lineSegments geometry={edges}>
          <lineBasicMaterial color={STORY_COLORS.structure} transparent opacity={0.4} />
        </lineSegments>
        {positions.map((p, n) => (
          <group key={n} position={p}>
            <mesh
              ref={(m) => {
                nodes.current[n] = m;
              }}
              {...(props.onToggle && n !== LEARNER_NODE && { onClick: click(n) })}
            >
              <icosahedronGeometry args={[n === LEARNER_NODE ? 0.2 : 0.14, 0]} />
              <meshBasicMaterial toneMapped={false} />
            </mesh>
            <mesh
              ref={(m) => {
                ledgers.current[n] = m;
              }}
              position={p.clone().normalize().multiplyScalar(0.3)}
              visible={false}
            >
              <boxGeometry args={[0.12, 0.12, 0.12]} />
              <meshBasicMaterial color={STORY_COLORS.genesis} toneMapped={false} />
            </mesh>
          </group>
        ))}
        <instancedMesh ref={packets} args={[undefined, undefined, STORY_NETWORK.points.length]}>
          <sphereGeometry args={[1, 12, 12]} />
          <meshBasicMaterial color={STORY_COLORS.ink} toneMapped={false} />
        </instancedMesh>
        {props.visible && learner && (
          <Html
            position={learner.clone().multiplyScalar(1.22)}
            portal={props.overlay}
            zIndexRange={[10, 0]}
          >
            <span className="story-tag is-genesis">{props.youLabel}</span>
          </Html>
        )}
      </group>
    </group>
  );
}
