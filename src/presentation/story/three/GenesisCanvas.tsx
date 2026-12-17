import { useEffect, useMemo, type MutableRefObject } from 'react';
import { Canvas } from '@react-three/fiber';
import type { GenesisField, GenesisSceneId } from '@application/index';
import { SceneFrame } from '../../scenes/SceneFrame';
import type { MiningFeed } from '../useGenesisMining';
import { CameraRig, GENESIS_POSES } from './CameraRig';
import { createGlyphAtlas, STORY_COLORS } from './glyphs';
import { HeaderBlock } from './HeaderBlock';
import { Letter } from './Letter';
import { MiningColumn } from './MiningColumn';
import { RewardCase } from './RewardCase';
import { SatoshiFigure } from './SatoshiFigure';
import { Starfield } from './Starfield';
import { Workspace } from './Workspace';

export interface GenesisCanvasProps {
  readonly scene: GenesisSceneId;
  readonly letterOpen: boolean;
  readonly decoded: boolean;
  readonly assembled: boolean;
  readonly found: boolean;
  readonly fields: readonly GenesisField[];
  readonly headline: string;
  readonly feed: MutableRefObject<MiningFeed>;
  readonly motion: boolean;
  readonly targetLabel: string;
}

/** The whole chapter is one continuous space; scenes are camera positions in it. */
export default function GenesisCanvas(props: GenesisCanvasProps) {
  const { scene, motion } = props;
  const atlas = useMemo(() => createGlyphAtlas(), []);
  useEffect(() => () => atlas.dispose(), [atlas]);
  const blockVisible = scene === 'assemble' || scene === 'mine' || scene === 'witness';

  return (
    <SceneFrame>
      {(overlay) => (
        <Canvas
          camera={{ position: [0, 2.6, 8.6], fov: 42, near: 0.1, far: 120 }}
          dpr={[1, 1.75]}
          gl={{ antialias: true, powerPreference: 'high-performance' }}
          aria-hidden
        >
          <color attach="background" args={[STORY_COLORS.void]} />
          <fog attach="fog" args={[STORY_COLORS.void, 9, 40]} />
          <CameraRig pose={GENESIS_POSES[scene]} motion={motion} />
          <Starfield atlas={atlas} count={1400} motion={motion} />
          <Letter open={props.letterOpen} visible={scene === 'letter'} motion={motion} />
          <Workspace decoded={props.decoded} headline={props.headline} motion={motion} />
          <SatoshiFigure
            atlas={atlas}
            leaving={props.found && scene === 'witness'}
            motion={motion}
          />
          <HeaderBlock
            fields={props.fields}
            assembled={props.assembled}
            visible={blockVisible}
            found={props.found}
            motion={motion}
          />
          <MiningColumn
            feed={props.feed}
            visible={scene === 'mine' || scene === 'witness'}
            found={props.found}
            motion={motion}
            overlay={overlay}
            targetLabel={props.targetLabel}
          />
          <RewardCase visible={props.found && scene === 'witness'} motion={motion} />
        </Canvas>
      )}
    </SceneFrame>
  );
}
