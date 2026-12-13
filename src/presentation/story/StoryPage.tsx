import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  type KeyboardEvent,
} from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  decodeGenesisHeadline,
  GENESIS,
  GENESIS_SCENES,
  genesisFields,
  genesisScene,
  type GenesisSceneId,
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
import { initialStory, LAYERS, storyReducer } from './storyReducer';
import { useGenesisMining } from './useGenesisMining';

const GenesisCanvas = lazy(() => import('./three/GenesisCanvas'));

const indexOf = (id: string | null) =>
  Math.max(
    0,
    GENESIS_SCENES.findIndex((s) => s.id === id),
  );

/**
 * Chapter 1, "The first block": a learner-paced, cinematic story over a live
 * 3D space. Each scene has one thing to do; Next is never blocked. The scene
 * is kept in the URL (?scene=…), so any moment can be linked to.
 */
export function StoryPage() {
  const { t } = useI18n();
  const [search, setSearch] = useSearchParams();
  const [state, dispatch] = useReducer(storyReducer, undefined, initialStory);
  const index = indexOf(search.get('scene'));
  const scene = genesisScene(index);
  const go = useCallback(
    (i: number) => {
      const target = genesisScene(i);
      if (target.id !== scene.id) setSearch({ scene: target.id });
    },
    [scene.id, setSearch],
  );
  const motion = !usePrefersReducedMotion();
  const mining = useGenesisMining();
  const fields = useMemo(() => genesisFields(), []);
  const headline = useMemo(() => decodeGenesisHeadline().headline, []);
  const done = (a: SceneAction) => state.done.has(a);
  const complete = useCallback((action: SceneAction) => dispatch({ type: 'complete', action }), []);

  useEffect(() => {
    if (mining.status === 'found') complete('mine');
  }, [mining.status, complete]);

  function onKeyDown(e: KeyboardEvent<HTMLElement>) {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLButtonElement) return;
    if (e.key === 'ArrowRight') go(index + 1);
    if (e.key === 'ArrowLeft') go(index - 1);
  }

  const title = (id: GenesisSceneId) => t(`story.genesis.${id}.title`);
  const body = t(`story.genesis.${scene.id}.${state.layer}`, {
    workers: mining.parallelism,
    hash: mining.witness?.hash ?? GENESIS.hash,
  });

  return (
    <section className="story" aria-labelledby="story-title" onKeyDown={onKeyDown}>
      <div className="story-stage">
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
      </div>

      <div className="story-panel">
        <p className="story-chapter">{t('story.genesis.chapter')}</p>
        <h1 id="story-title" className="story-title" aria-live="polite">
          <time dateTime={scene.at}>{title(scene.id)}</time>
        </h1>

        <div className="story-layers" role="group" aria-label={t('story.layer.label')}>
          {LAYERS.map((l) => (
            <button
              key={l}
              type="button"
              aria-pressed={state.layer === l}
              onClick={() => dispatch({ type: 'layer', layer: l })}
            >
              {t(`story.layer.${l}`)}
            </button>
          ))}
        </div>

        {state.layer === 'code' ? (
          <pre className="story-code" lang="en">
            {body}
          </pre>
        ) : (
          <p className="story-text">{body}</p>
        )}

        <div className="story-act">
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
        </div>

        <details className="story-sources">
          <summary>{t('story.sources')}</summary>
          <ul>
            {scene.sources.map((s) => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noreferrer">
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </details>
      </div>

      <nav className="story-timeline" aria-label={t('story.nav.label')}>
        <button
          type="button"
          className="story-step"
          aria-label={t('story.nav.prev')}
          disabled={index === 0}
          onClick={() => go(index - 1)}
        >
          ◀
        </button>
        <ol>
          {GENESIS_SCENES.map((s, i) => (
            <li key={s.id}>
              <button
                type="button"
                className={i === index ? 'is-current' : i < index ? 'is-past' : ''}
                aria-current={i === index ? 'step' : undefined}
                aria-label={t('story.nav.scene', { n: i + 1, title: title(s.id) })}
                onClick={() => go(i)}
              >
                <span className="story-dot" aria-hidden="true" />
                <span className="story-step-title" aria-hidden="true">
                  {title(s.id)}
                </span>
              </button>
            </li>
          ))}
        </ol>
        <button
          type="button"
          className="story-step is-next"
          aria-label={t('story.nav.next')}
          disabled={index === GENESIS_SCENES.length - 1}
          onClick={() => go(index + 1)}
        >
          ▶
        </button>
      </nav>
    </section>
  );
}
