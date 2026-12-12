import { useMemo, type RefObject } from 'react';
import { Canvas } from '@react-three/fiber';
import { Html, Line, OrbitControls } from '@react-three/drei';
import type { TreeNodeView } from '@application/index';
import { SceneFrame } from './SceneFrame';

export type NodeRole = 'changed' | 'path' | 'sibling' | 'selected';

export interface TreeSceneProps {
  readonly nodes: readonly TreeNodeView[];
  readonly depth: number;
  readonly roles: ReadonlyMap<string, NodeRole>;
  readonly onSelectLeaf?: ((index: number) => void) | undefined;
}

const COLORS: Record<NodeRole | 'idle', string> = {
  idle: '#475569',
  changed: '#fb923c',
  path: '#5eead4',
  sibling: '#818cf8',
  selected: '#5eead4',
};
const LEVEL_GAP = 1.5;

type V3 = [number, number, number];

/** Leaves spread on the x axis; each parent sits above the middle of its children. */
function layout(nodes: readonly TreeNodeView[]): Map<string, V3> {
  const pos = new Map<string, V3>();
  const leaves = nodes.filter((n) => n.level === 0);
  const spacing = Math.min(1.5, 12 / Math.max(leaves.length, 1));
  for (const leaf of leaves)
    pos.set(leaf.id, [(leaf.index - (leaves.length - 1) / 2) * spacing, 0, 0]);
  const byLevel = [...nodes].sort((a, b) => a.level - b.level);
  for (const n of byLevel) {
    if (n.level === 0) continue;
    const xs = n.children.map((c) => pos.get(c)?.[0] ?? 0);
    const x = xs.reduce((s, v) => s + v, 0) / Math.max(xs.length, 1);
    pos.set(n.id, [x, n.level * LEVEL_GAP, 0]);
  }
  return pos;
}

function truncate(text: string, max: number) {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function Tree({
  nodes,
  depth,
  roles,
  onSelectLeaf,
  overlay,
}: TreeSceneProps & { overlay: RefObject<HTMLDivElement> }) {
  const pos = useMemo(() => layout(nodes), [nodes]);

  return (
    <group position={[0, -depth * LEVEL_GAP * 0.5, 0]}>
      {nodes.flatMap((n) =>
        n.children.map((c) => {
          const from = pos.get(c);
          const to = pos.get(n.id);
          if (!from || !to) return null;
          const childRole = roles.get(c);
          const parentRole = roles.get(n.id);
          const hot =
            (parentRole === 'changed' && childRole === 'changed') ||
            ((parentRole === 'path' || parentRole === 'selected') &&
              (childRole === 'path' || childRole === 'selected' || childRole === 'sibling'));
          return (
            <Line
              key={`${c}-${n.id}`}
              points={[from, to]}
              color={
                hot
                  ? COLORS[childRole === 'sibling' ? 'sibling' : (parentRole ?? 'idle')]
                  : '#3b4a6b'
              }
              lineWidth={hot ? 2.5 : 1.2}
            />
          );
        }),
      )}

      {nodes.map((n) => {
        const p = pos.get(n.id);
        if (!p) return null;
        const role = roles.get(n.id);
        const isRoot = n.level === depth;
        const size = isRoot ? 0.62 : n.level === 0 ? 0.5 : 0.42;
        const leafIndex = n.level === 0 ? n.index : undefined;
        return (
          <group key={n.id} position={p}>
            <mesh
              onClick={(e) => {
                if (leafIndex === undefined || !onSelectLeaf) return;
                e.stopPropagation();
                onSelectLeaf(leafIndex);
              }}
            >
              <boxGeometry args={[size, size, size]} />
              <meshStandardMaterial
                color={COLORS[role ?? 'idle']}
                emissive={role ? COLORS[role] : '#000000'}
                emissiveIntensity={role ? 0.35 : 0}
                roughness={0.4}
              />
            </mesh>
            <Html
              position={[0, n.level === 0 ? -0.55 : 0.5, 0]}
              center
              portal={overlay}
              zIndexRange={[10, 0]}
            >
              <div className={`tree-label${role ? ` is-${role}` : ''}`}>
                {isRoot && <strong>kök </strong>}
                <code>{n.shortHash}</code>
                {n.label !== undefined && <span>{truncate(n.label, 16)}</span>}
              </div>
            </Html>
          </group>
        );
      })}
    </group>
  );
}

export default function TreeScene(props: TreeSceneProps) {
  return (
    <SceneFrame>
      {(overlay) => (
        <Canvas camera={{ position: [0, 1.2, 10], fov: 45 }} dpr={[1, 2]}>
          <ambientLight intensity={0.6} />
          <directionalLight position={[4, 8, 6]} intensity={1.3} />
          <Tree {...props} overlay={overlay} />
          <OrbitControls enablePan={false} minDistance={5} maxDistance={20} />
        </Canvas>
      )}
    </SceneFrame>
  );
}
