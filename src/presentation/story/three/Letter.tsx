import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CanvasTexture, type Group } from 'three';
import { STORY_COLORS } from './glyphs';

/**
 * The first lines of the real email, word for word (Satoshi Nakamoto Institute,
 * cryptography list, 31 Oct 2008). Kept in English: it is a quoted document.
 */
const EMAIL = [
  ['From:', 'Satoshi Nakamoto'],
  ['Subject:', 'Bitcoin P2P e-cash paper'],
  ['Date:', 'October 31, 2008 at 18:10:00 UTC'],
  ['', ''],
  ['', "I've been working on a new electronic cash system that's fully"],
  ['', 'peer-to-peer, with no trusted third party.'],
  ['', ''],
  ['', 'The paper is available at:'],
  ['', 'http://www.bitcoin.org/bitcoin.pdf'],
] as const;

function drawEmail(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.fillStyle = '#0b1530';
  ctx.fillRect(0, 0, 1024, 640);
  ctx.strokeStyle = 'rgba(129,140,248,0.6)';
  ctx.lineWidth = 3;
  ctx.strokeRect(6, 6, 1012, 628);
  EMAIL.forEach(([label, text], i) => {
    const y = 78 + i * 58;
    if (label) {
      ctx.font = '600 30px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = 'rgba(154,164,191,0.9)';
      ctx.fillText(label, 48, y);
    }
    ctx.font = label
      ? '600 30px ui-monospace, Menlo, monospace'
      : '32px Georgia, "Iowan Old Style", serif';
    ctx.fillStyle = i === 1 ? STORY_COLORS.genesis : label ? STORY_COLORS.ink : STORY_COLORS.data;
    ctx.fillText(text, label ? 210 : 48, y);
  });
  return canvas;
}

/** The 2008 email as a sheet of light: folded far away, unfolds toward the viewer when opened. */
export function Letter({
  open,
  visible,
  motion,
}: {
  open: boolean;
  visible: boolean;
  motion: boolean;
}) {
  const group = useRef<Group>(null);
  const t = useRef(0);
  const texture = useMemo(() => new CanvasTexture(drawEmail()), []);
  useEffect(() => () => texture.dispose(), [texture]);
  useFrame((state, delta) => {
    const g = group.current;
    if (!g) return;
    g.visible = visible;
    t.current = open ? Math.min(1, t.current + (motion ? delta / 1.4 : 1)) : 0;
    const k = 1 - (1 - t.current) ** 3;
    const bob = motion ? Math.sin(state.clock.elapsedTime * 0.8) * 0.04 : 0;
    g.position.set(0, 2.55 + bob, 2.2 + k * 3.2);
    g.rotation.set(-0.08 * (1 - k), (1 - k) * 0.9, (1 - k) * 0.12);
    g.scale.setScalar(0.45 + 0.55 * k);
  });
  return (
    <group ref={group}>
      <mesh>
        <planeGeometry args={[3.2, 2]} />
        <meshBasicMaterial map={texture} transparent opacity={0.96} toneMapped={false} />
      </mesh>
    </group>
  );
}
