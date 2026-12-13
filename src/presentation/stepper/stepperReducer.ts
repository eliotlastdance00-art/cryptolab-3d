/**
 * Playback state machine for any step trace. Pure, so it is tested without a
 * DOM; `total` travels with the actions that need it, which keeps the state
 * valid when the trace underneath is replaced.
 */
export const SPEEDS = [1, 2, 4, 8, 16] as const;
export type Speed = (typeof SPEEDS)[number];

export interface StepperState {
  readonly index: number;
  readonly playing: boolean;
  /** Steps per second while playing. */
  readonly speed: Speed;
  /** Identity of the trace being played; a new key restarts playback. */
  readonly key: string;
}

export type StepperAction =
  | { readonly type: 'next' | 'last' | 'toggle' | 'tick'; readonly total: number }
  | { readonly type: 'prev' | 'first' | 'pause' }
  | { readonly type: 'seek'; readonly index: number; readonly total: number }
  | { readonly type: 'speed'; readonly speed: Speed }
  | { readonly type: 'reset'; readonly key: string; readonly index: number };

const clamp = (i: number, total: number) => Math.max(0, Math.min(i, total - 1));

export function stepperReducer(s: StepperState, a: StepperAction): StepperState {
  switch (a.type) {
    case 'next':
      return { ...s, playing: false, index: clamp(s.index + 1, a.total) };
    case 'prev':
      return { ...s, playing: false, index: Math.max(0, s.index - 1) };
    case 'first':
      return { ...s, playing: false, index: 0 };
    case 'last':
      return { ...s, playing: false, index: clamp(a.total - 1, a.total) };
    case 'seek':
      return { ...s, playing: false, index: clamp(a.index, a.total) };
    case 'pause':
      return s.playing ? { ...s, playing: false } : s;
    case 'toggle':
      if (s.playing) return { ...s, playing: false };
      // Play from the start when already at the end.
      return { ...s, playing: a.total > 1, index: s.index >= a.total - 1 ? 0 : s.index };
    case 'tick': {
      if (!s.playing) return s;
      const index = clamp(s.index + 1, a.total);
      return { ...s, index, playing: index < a.total - 1 };
    }
    case 'speed':
      return { ...s, speed: a.speed };
    case 'reset':
      return { ...s, key: a.key, index: Math.max(0, a.index), playing: false };
  }
}
