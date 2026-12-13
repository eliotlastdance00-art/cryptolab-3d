import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BoxGeometry,
  CanvasTexture,
  EdgesGeometry,
  type Mesh,
  type MeshBasicMaterial,
} from 'three';
import { GENESIS } from '@application/index';
import { STORY_COLORS } from './glyphs';

const W = 512;
const H = 320;

/** The monitor: scrolling coinbase bytes, or, once decoded, the headline they hold. */
function drawScreen(
  ctx: CanvasRenderingContext2D,
  decoded: number,
  scroll: number,
  headline: string,
) {
  ctx.fillStyle = '#04110f';
  ctx.fillRect(0, 0, W, H);
  ctx.font = '600 15px ui-monospace, SFMono-Regular, Menlo, monospace';
  const hex = GENESIS.coinbaseScriptSigHex.match(/../g) ?? [];
  // Rows of 16 bytes; the headline bytes (offset 7…75) brighten as they are decoded.
  for (let row = 0; row < 12; row++) {
    for (let col = 0; col < 16; col++) {
      const i = (row * 16 + col + Math.floor(scroll)) % hex.length;
      const inText = i >= 7 && i < 7 + 69;
      ctx.fillStyle =
        inText && decoded > 0
          ? `rgba(251,191,36,${0.25 + 0.5 * decoded})`
          : 'rgba(94,234,212,0.55)';
      ctx.fillText(hex[i] ?? '', 18 + col * 30, 28 + row * 22);
    }
  }
  if (decoded > 0) {
    ctx.fillStyle = `rgba(6,9,20,${0.82 * decoded})`;
    ctx.fillRect(0, H * 0.52, W, H * 0.48);
    ctx.fillStyle = `rgba(251,191,36,${decoded})`;
    ctx.font = '700 22px Georgia, "Iowan Old Style", serif';
    const shown = headline.slice(0, Math.ceil(headline.length * decoded));
    const words = shown.split(' ');
    let line = '';
    let y = H * 0.64;
    for (const w of words) {
      if (ctx.measureText(`${line}${w} `).width > W - 40) {
        ctx.fillText(line, 20, y);
        line = '';
        y += 30;
      }
      line += `${w} `;
    }
    ctx.fillText(line, 20, y);
  }
}

interface Props {
  readonly decoded: boolean;
  readonly headline: string;
  readonly motion: boolean;
}

/** A desk in the void: glowing edges only, a monitor, nothing that dates or brands it. */
export function Workspace({ decoded, headline, motion }: Props) {
  const canvas = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    return c;
  }, []);
  const texture = useMemo(() => new CanvasTexture(canvas), [canvas]);
  const deskEdges = useMemo(() => new EdgesGeometry(new BoxGeometry(2.4, 0.06, 1.1)), []);
  const monitorEdges = useMemo(() => new EdgesGeometry(new BoxGeometry(1.32, 0.86, 0.08)), []);
  const state = useRef({ decode: 0, scroll: 0, last: -1 });
  const screen = useRef<Mesh>(null);

  useEffect(
    () => () => {
      texture.dispose();
      deskEdges.dispose();
      monitorEdges.dispose();
    },
    [texture, deskEdges, monitorEdges],
  );

  useFrame((_, delta) => {
    const s = state.current;
    s.decode = decoded ? (motion ? Math.min(1, s.decode + delta / 2.4) : 1) : 0;
    if (motion && s.decode === 0) s.scroll += delta * 3;
    const key = Math.round(s.decode * 60) * 1000 + Math.floor(s.scroll);
    if (key === s.last) return; // redraw only when something visible changed
    s.last = key;
    // Reach the texture through the mesh ref: three objects are mutated per frame.
    const map = (screen.current?.material as MeshBasicMaterial | undefined)?.map;
    const ctx = (map?.image as HTMLCanvasElement | undefined)?.getContext('2d');
    if (!map || !ctx) return;
    drawScreen(ctx, s.decode, s.scroll, headline);
    map.needsUpdate = true;
  });

  return (
    <group>
      <lineSegments geometry={deskEdges} position={[0, 1.05, -0.3]}>
        <lineBasicMaterial color={STORY_COLORS.structure} transparent opacity={0.7} />
      </lineSegments>
      <mesh position={[0, 1.05, -0.3]}>
        <boxGeometry args={[2.4, 0.06, 1.1]} />
        <meshBasicMaterial color="#0c1330" transparent opacity={0.6} />
      </mesh>
      <group position={[0, 1.6, -0.62]}>
        <lineSegments geometry={monitorEdges}>
          <lineBasicMaterial color={STORY_COLORS.structure} />
        </lineSegments>
        <mesh ref={screen} position={[0, 0, 0.045]}>
          <planeGeometry args={[1.24, 0.775]} />
          <meshBasicMaterial map={texture} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}
