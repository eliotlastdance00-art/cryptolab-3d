import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BoxGeometry, EdgesGeometry, type Group } from 'three';
import { STORY_COLORS } from './glyphs';

/** 50 BTC that can never be spent: a coin sealed in glass. */
export function RewardCase({ visible, motion }: { visible: boolean; motion: boolean }) {
  const edges = useMemo(() => new EdgesGeometry(new BoxGeometry(0.9, 0.9, 0.9)), []);
  const coin = useRef<Group>(null);
  const grow = useRef(0);
  useEffect(() => () => edges.dispose(), [edges]);
  useFrame((state, delta) => {
    grow.current = visible ? Math.min(1, grow.current + (motion ? delta / 1.2 : 1)) : 0;
    if (!coin.current) return;
    coin.current.scale.setScalar(1 - (1 - grow.current) ** 3);
    if (motion) coin.current.rotation.y = state.clock.elapsedTime * 0.8;
  });
  return (
    <group position={[-1.95, 1.6, -0.25]} visible={visible}>
      <lineSegments geometry={edges}>
        <lineBasicMaterial color={STORY_COLORS.ink} transparent opacity={0.45} />
      </lineSegments>
      <group ref={coin}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.3, 0.3, 0.06, 48]} />
          <meshBasicMaterial color={STORY_COLORS.genesis} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}
