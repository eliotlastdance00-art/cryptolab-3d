import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { Html } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { CanvasTexture, type Group, type Mesh, type MeshBasicMaterial } from 'three';
import type { CoinPart } from '@application/index';
import { isTall, type Box } from './framing';
import { STORY_COLORS } from './glyphs';

export const CAPSULE_CENTER = [0, 2, 0] as const;

/** Input → output: side by side, or input above output on a tall frame. */
const WIDE = { input: [-1.45, 0], output: [1.55, 0], coin: [1.55, 1.25], box: [5.9, 3.6] } as const;
const TALL = { input: [0, 1.35], output: [0, -1], coin: [0, 0.1], box: [2.9, 4.5] } as const;
const layoutFor = (stage: Box) => (isTall(stage) ? TALL : WIDE);

/** How much room the cards and the risen coin need. */
export function capsuleBox(stage: Box): Box {
  const [width, height] = layoutFor(stage).box;
  return { width, height };
}

const MONO = 'ui-monospace, SFMono-Regular, Menlo, monospace';

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > width && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  return line ? [...lines, line] : lines;
}

/** A card face: a framed dark sheet with a mono caption and lines of text. */
function drawCard(caption: string, lines: readonly string[], accent: string, big = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.fillStyle = '#0b1530';
  ctx.fillRect(0, 0, 1024, 512);
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.7;
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, 1012, 500);
  ctx.globalAlpha = 1;
  ctx.font = `600 30px ${MONO}`;
  ctx.fillStyle = 'rgba(154,164,191,0.95)';
  ctx.fillText(caption, 44, 64);
  ctx.fillStyle = accent;
  ctx.font = big ? `700 76px ${MONO}` : '40px Georgia, "Iowan Old Style", serif';
  const body = big ? lines : lines.flatMap((l) => wrap(ctx, l, 936));
  body.forEach((l, i) => ctx.fillText(l, 44, (big ? 210 : 150) + i * (big ? 100 : 58)));
  return canvas;
}

export interface CoinbaseCapsuleProps {
  readonly visible: boolean;
  /** The learner found the coin: it rises out of the output. */
  readonly revealed: boolean;
  /** The learner's current guess; the card it names lights up. */
  readonly guess: CoinPart | undefined;
  readonly headline: string;
  readonly rewardSat: string;
  readonly inputLabel: string;
  readonly outputLabel: string;
  readonly motion: boolean;
  readonly overlay: RefObject<HTMLDivElement>;
}

/**
 * The genesis coinbase, opened: on the left its input (no previous coin, and
 * the headline as a note), on the right its output (5,000,000,000 sat). When
 * the learner finds where the money is, the coin lifts out of the output and
 * the note dims: the text never created anything.
 */
export function CoinbaseCapsule(props: CoinbaseCapsuleProps) {
  const { revealed, motion } = props;
  const layout = useThree((s) => layoutFor(s.size));
  const inputTex = useMemo(
    () =>
      new CanvasTexture(
        drawCard(
          'input · prevTxid 0000…0000 : ffffffff',
          [`“${props.headline}”`],
          STORY_COLORS.structure,
        ),
      ),
    [props.headline],
  );
  const outputTex = useMemo(
    () =>
      new CanvasTexture(
        drawCard(
          'output · value',
          [`${props.rewardSat} sat`, '= 50 BTC'],
          STORY_COLORS.genesis,
          true,
        ),
      ),
    [props.rewardSat],
  );
  useEffect(() => () => (inputTex.dispose(), outputTex.dispose()), [inputTex, outputTex]);

  const coin = useRef<Group>(null);
  const input = useRef<Mesh>(null);
  const rise = useRef(0);
  useFrame((state, delta) => {
    rise.current = revealed ? Math.min(1, rise.current + (motion ? delta / 1.3 : 1)) : 0;
    const k = 1 - (1 - rise.current) ** 3;
    if (coin.current) {
      coin.current.visible = rise.current > 0;
      const [x, top] = layout.coin;
      const from = layout.output[1] + 0.1;
      coin.current.position.set(x, from + k * (top - from), 0.35);
      coin.current.scale.setScalar(0.2 + 0.8 * k);
      if (motion) coin.current.rotation.y = state.clock.elapsedTime * 1.1;
    }
    const m = input.current?.material as MeshBasicMaterial | undefined;
    if (m) m.opacity = 1 - 0.55 * k;
  });

  const ring = (part: CoinPart) =>
    props.guess === part ? (part === 'output' ? STORY_COLORS.genesis : STORY_COLORS.miss) : null;

  return (
    <group position={CAPSULE_CENTER} visible={props.visible}>
      <mesh ref={input} position={[...layout.input, 0]}>
        <planeGeometry args={[2.6, 1.3]} />
        <meshBasicMaterial map={inputTex} transparent toneMapped={false} />
      </mesh>
      <mesh position={[...layout.output, 0]}>
        <planeGeometry args={[2.2, 1.1]} />
        <meshBasicMaterial map={outputTex} transparent toneMapped={false} />
      </mesh>
      {(['headline', 'output'] as const).map((part) => {
        const color = ring(part);
        return color ? (
          <mesh key={part} position={[...layout[part === 'output' ? 'output' : 'input'], -0.01]}>
            <planeGeometry args={part === 'output' ? [2.32, 1.22] : [2.72, 1.42]} />
            <meshBasicMaterial color={color} transparent opacity={0.55} toneMapped={false} />
          </mesh>
        ) : null;
      })}
      <group ref={coin} visible={false}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.34, 0.34, 0.07, 48]} />
          <meshBasicMaterial color={STORY_COLORS.genesis} toneMapped={false} />
        </mesh>
        <mesh>
          <torusGeometry args={[0.5, 0.012, 8, 64]} />
          <meshBasicMaterial color={STORY_COLORS.genesis} transparent opacity={0.6} />
        </mesh>
      </group>
      {props.visible && (
        <>
          <Html
            position={[layout.input[0] - 1.25, layout.input[1] + 0.87, 0]}
            portal={props.overlay}
            zIndexRange={[10, 0]}
          >
            <span className="story-tag is-structure">{props.inputLabel}</span>
          </Html>
          <Html
            position={[layout.output[0] - 1.05, layout.output[1] - 0.65, 0]}
            portal={props.overlay}
            zIndexRange={[10, 0]}
          >
            <span className="story-tag is-genesis">{props.outputLabel}</span>
          </Html>
        </>
      )}
    </group>
  );
}
