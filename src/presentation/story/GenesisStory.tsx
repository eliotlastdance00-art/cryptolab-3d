import { lazy, Suspense, useCallback, useEffect, useMemo, useReducer } from 'react';
import {
  decodeGenesisHeadline,
  GENESIS,
  GENESIS_SCENES,
  genesisFields,
  type SceneAction,
} from '@application/index';
import { useI18n } from '../i18n';
import { usePrefersReducedMotion } from '../stepper/useStepper';
import {
  AssemblePanel,
  HeadlinePanel,
  LetterPanel,
  MinePanel,
  WitnessPanel,
} from './panels/ScenePanels';
import { StoryShell, useSceneIndex } from './StoryShell';
import { initialStory, storyReducer } from './storyReducer';
import { useGenesisMining } from './useGenesisMining';

const GenesisCanvas = lazy(() => import('./three/GenesisCanvas'));

/**
 * Chapter 1, "The first block": a learner-paced, cinematic story over a live
 * 3D space. Each scene has one thing to do; Next is never blocked. The scene
 * is kept in the URL (?scene=…), so any moment can be linked to.
 */
export function GenesisStory() {
  const { t } = useI18n();
  const { index, scene, go } = useSceneIndex(GENESIS_SCENES);
  const [state, dispatch] = useReducer(storyReducer, undefined, initialStory);
  const motion = !usePrefersReducedMotion();
  const mining = useGenesisMining();
  const fields = useMemo(() => genesisFields(), []);
  const headline = useMemo(() => decodeGenesisHeadline().headline, []);
  const done = (a: SceneAction) => state.done.has(a);
  const complete = useCallback((action: SceneAction) => dispatch({ type: 'complete', action }), []);

  useEffect(() => {
    if (mining.status === 'found') complete('mine');
  }, [mining.status, complete]);

  return (
    <StoryShell
      chapter="genesis"
      scenes={GENESIS_SCENES}
      index={index}
      go={go}
      layer={state.layer}
      onLayer={(layer) => dispatch({ type: 'layer', layer })}
      body={t(`story.genesis.${scene.id}.${state.layer}`, {
        workers: mining.parallelism,
        hash: mining.witness?.hash ?? GENESIS.hash,
      })}
      stage={
        <Suspense fallback={<p className="story-loading">{t('story.loading')}</p>}>
          <GenesisCanvas
            scene={scene.id}
            letterOpen={done('open-letter')}
            decoded={done('decode')}
            assembled={done('assemble')}
            found={mining.status === 'found'}
            fields={fields}
            headline={headline}
            feed={mining.feed}
            motion={motion}
            targetLabel={t('story.genesis.mine.target')}
          />
        </Suspense>
      }
      act={
        <>
          {scene.id === 'letter' && (
            <LetterPanel done={done('open-letter')} onDone={() => complete('open-letter')} />
          )}
          {scene.id === 'headline' && (
            <HeadlinePanel done={done('decode')} onDone={() => complete('decode')} />
          )}
          {scene.id === 'assemble' && (
            <AssemblePanel
              fields={fields}
              done={done('assemble')}
              onDone={() => complete('assemble')}
            />
          )}
          {scene.id === 'mine' && (
            <MinePanel
              status={mining.status}
              progress={mining.progress}
              parallelism={mining.parallelism}
              onStart={mining.start}
              onStop={mining.stop}
            />
          )}
          {scene.id === 'witness' && <WitnessPanel witness={mining.witness} />}
        </>
      }
    />
  );
}
