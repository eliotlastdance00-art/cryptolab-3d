import { useEffect, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { Vector3 } from 'three';
import type { CoinPart, NewCoinsSceneId } from '@application/index';
import { SceneFrame } from '../../scenes/SceneFrame';
import { CameraRig, type Pose } from './CameraRig';
import { CAPSULE_CENTER, capsuleBox, CoinbaseCapsule } from './CoinbaseCapsule';
import { createGlyphAtlas, STORY_COLORS } from './glyphs';
import { GLOBE_BOX, GLOBE_CENTER, NetworkGlobe, type Broadcast } from './NetworkGlobe';
import { Starfield } from './Starfield';
import { STAIRS_BOX, STAIRS_CENTER, SubsidyStairs } from './SubsidyStairs';

const at = (c: readonly number[], dx: number, dy: number, dz: number) =>
  new Vector3((c[0] ?? 0) + dx, (c[1] ?? 0) + dy, (c[2] ?? 0) + dz);

const globe = () => GLOBE_BOX;

/** Chapter 2: the coinbase up close, the stairs to the side, the globe far behind. */
const POSES: Record<NewCoinsSceneId, Pose> = {
  coinbase: {
    pos: at(CAPSULE_CENTER, 0, 0.4, 5.4),
    look: at(CAPSULE_CENTER, 0, 0.1, 0),
    fit: capsuleBox,
  },
  rule: {
    pos: at(STAIRS_CENTER, 0, 2.2, 6.6),
    look: at(STAIRS_CENTER, 0, 1.9, 0),
    fit: () => STAIRS_BOX,
  },
  cheat: { pos: at(GLOBE_CENTER, 0, 1.4, 7.4), look: at(GLOBE_CENTER, 0, 0, 0), fit: globe },
  network: { pos: at(GLOBE_CENTER, 2.6, 2.4, 6.6), look: at(GLOBE_CENTER, 0, 0, 0), fit: globe },
  recap: { pos: at(GLOBE_CENTER, -1.2, 1.2, 9.4), look: at(GLOBE_CENTER, 0, 0, 0), fit: globe },
};

export interface NewCoinsCanvasProps {
  readonly scene: NewCoinsSceneId;
  readonly revealed: boolean;
  readonly guess: CoinPart | undefined;
  readonly headline: string;
  readonly rewardSat: string;
  readonly era: number;
  readonly offline: ReadonlySet<number>;
  readonly broadcast: Broadcast | undefined;
  readonly onToggle: (node: number) => void;
  readonly labels: {
    readonly input: string;
    readonly output: string;
    readonly cap: string;
    readonly you: string;
  };
  readonly motion: boolean;
}

export default function NewCoinsCanvas(props: NewCoinsCanvasProps) {
  const { scene, motion, labels } = props;
  const atlas = useMemo(() => createGlyphAtlas(), []);
  useEffect(() => () => atlas.dispose(), [atlas]);
  const onGlobe = scene === 'cheat' || scene === 'network' || scene === 'recap';

  return (
    <SceneFrame>
      {(overlay) => (
        <Canvas
          camera={{ position: POSES.coinbase.pos.toArray(), fov: 42, near: 0.1, far: 120 }}
          dpr={[1, 1.75]}
          gl={{ antialias: true, powerPreference: 'high-performance' }}
          aria-hidden
        >
          <color attach="background" args={[STORY_COLORS.void]} />
          <fog attach="fog" args={[STORY_COLORS.void, 10, 42]} />
          <CameraRig pose={POSES[scene]} motion={motion} />
          <Starfield atlas={atlas} count={1400} motion={motion} />
          <CoinbaseCapsule
            visible={scene === 'coinbase'}
            revealed={props.revealed}
            guess={props.guess}
            headline={props.headline}
            rewardSat={props.rewardSat}
            inputLabel={labels.input}
            outputLabel={labels.output}
            motion={motion}
            overlay={overlay}
          />
          <SubsidyStairs
            visible={scene === 'rule'}
            era={props.era}
            capLabel={labels.cap}
            motion={motion}
            overlay={overlay}
          />
          <NetworkGlobe
            visible={onGlobe}
            offline={props.offline}
            broadcast={props.broadcast}
            onToggle={scene === 'network' ? props.onToggle : undefined}
            youLabel={labels.you}
            motion={motion}
            overlay={overlay}
          />
        </Canvas>
      )}
    </SceneFrame>
  );
}
