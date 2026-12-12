import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, OrbitControls } from '@react-three/drei';
import type { Group } from 'three';

const BLOCKS = 5;

/** A slowly rotating chain of blocks: the visual identity of the app. */
function BlockChain() {
  const group = useRef<Group>(null);
  useFrame((_, dt) => {
    if (group.current) group.current.rotation.y += dt * 0.25;
  });
  return (
    <group ref={group}>
      {Array.from({ length: BLOCKS }, (_, i) => {
        const angle = (i / BLOCKS) * Math.PI * 2;
        const x = Math.cos(angle) * 2.4;
        const z = Math.sin(angle) * 2.4;
        return (
          <Float key={i} speed={1.5} floatIntensity={0.6}>
            <mesh position={[x, 0, z]} rotation={[0.4, angle, 0.2]}>
              <boxGeometry args={[0.9, 0.9, 0.9]} />
              <meshStandardMaterial color="#5eead4" metalness={0.3} roughness={0.25} />
            </mesh>
          </Float>
        );
      })}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.4, 0.03, 16, 120]} />
        <meshStandardMaterial color="#818cf8" emissive="#4338ca" emissiveIntensity={0.6} />
      </mesh>
    </group>
  );
}

export default function HeroScene() {
  return (
    <Canvas camera={{ position: [0, 2.2, 6], fov: 50 }} dpr={[1, 2]}>
      <ambientLight intensity={0.5} />
      <directionalLight position={[4, 6, 3]} intensity={1.4} />
      <pointLight position={[-4, -2, -3]} intensity={30} color="#818cf8" />
      <BlockChain />
      <OrbitControls enableZoom={false} enablePan={false} />
    </Canvas>
  );
}
