import { useCallback, type KeyboardEvent, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { message, sceneAt, type ChapterId, type ChapterScene } from '@application/index';
import { useI18n } from '../i18n';
import { LAYERS, type Layer } from './storyReducer';

/** Where the learner is in a chapter: the scene index lives in the URL (?scene=…). */
export function useSceneIndex<S extends ChapterScene>(scenes: readonly S[]) {
  const [search, setSearch] = useSearchParams();
  const index = Math.max(
    0,
    scenes.findIndex((s) => s.id === search.get('scene')),
  );
  const scene = sceneAt(scenes, index);
  const go = useCallback(
    (i: number) => {
      const target = sceneAt(scenes, i);
      if (target.id !== scene.id) setSearch({ scene: target.id });
    },
    [scenes, scene.id, setSearch],
  );
  return { index, scene, go };
}

export interface StoryShellProps {
  readonly chapter: ChapterId;
  readonly scenes: readonly ChapterScene[];
  readonly index: number;
  readonly go: (index: number) => void;
  readonly layer: Layer;
  readonly onLayer: (layer: Layer) => void;
  /** The current scene's text in the chosen layer. */
  readonly body: string;
  /** The 3D space behind the panel. */
  readonly stage: ReactNode;
  /** The one thing to do in the current scene. */
  readonly act: ReactNode;
}

/**
 * The frame every chapter shares: a live 3D stage, a caption panel with three
 * layers of depth (story → why → code), the scene's sources, and a timeline.
 * ←/→ move between scenes; Next is never blocked.
 */
export function StoryShell(props: StoryShellProps) {
  const { t, translate } = useI18n();
  const { chapter, scenes, index, go } = props;
  const scene = sceneAt(scenes, index);
  const title = (id: string) => translate(message(`story.${chapter}.${id}.title`));

  function onKeyDown(e: KeyboardEvent<HTMLElement>) {
    const target = e.target;
    if (target instanceof HTMLInputElement || target instanceof HTMLButtonElement) return;
    if (e.key === 'ArrowRight') go(index + 1);
    if (e.key === 'ArrowLeft') go(index - 1);
  }

  return (
    <section
      className={`story story--${chapter}`}
      aria-labelledby="story-title"
      onKeyDown={onKeyDown}
    >
      <div className="story-stage">{props.stage}</div>

      <div className="story-panel">
        <p className="story-chapter">{translate(message(`story.${chapter}.chapter`))}</p>
        <h1 id="story-title" className="story-title" aria-live="polite">
          {scene.at ? <time dateTime={scene.at}>{title(scene.id)}</time> : title(scene.id)}
        </h1>

        <div className="story-layers" role="group" aria-label={t('story.layer.label')}>
          {LAYERS.map((l) => (
            <button
              key={l}
              type="button"
              aria-pressed={props.layer === l}
              onClick={() => props.onLayer(l)}
            >
              {t(`story.layer.${l}`)}
            </button>
          ))}
        </div>

        {props.layer === 'code' ? (
          <pre className="story-code" lang="en">
            {props.body}
          </pre>
        ) : (
          <p className="story-text">{props.body}</p>
        )}

        <div className="story-act">{props.act}</div>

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
          {scenes.map((s, i) => (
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
          disabled={index === scenes.length - 1}
          onClick={() => go(index + 1)}
        >
          ▶
        </button>
      </nav>
    </section>
  );
}
