import type { SceneAction } from '@application/index';

/** How deep the explanation goes: the story, the reason, or the bytes and code. */
export type Layer = 'story' | 'why' | 'code';
export const LAYERS: readonly Layer[] = ['story', 'why', 'code'];

/**
 * What the learner has done in this chapter. The current scene is not here:
 * it lives in the URL (?scene=…), the one source of truth for where they are,
 * so links, reloads and the browser's Back button all agree.
 */
export interface StoryState {
  /** Actions the learner has done; they stay done when moving back and forth. */
  readonly done: ReadonlySet<SceneAction>;
  readonly layer: Layer;
}

export type StoryEvent =
  | { readonly type: 'complete'; readonly action: SceneAction }
  | { readonly type: 'layer'; readonly layer: Layer };

export const initialStory = (): StoryState => ({ done: new Set(), layer: 'story' });

export function storyReducer(state: StoryState, event: StoryEvent): StoryState {
  switch (event.type) {
    case 'complete':
      return state.done.has(event.action)
        ? state
        : { ...state, done: new Set([...state.done, event.action]) };
    case 'layer':
      return { ...state, layer: event.layer };
  }
}
