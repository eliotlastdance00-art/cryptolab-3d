import { useEffect, useReducer, useSyncExternalStore } from 'react';
import { stepperReducer, type Speed, type StepperAction } from './stepperReducer';

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

function subscribeReducedMotion(onChange: () => void) {
  const query = globalThis.matchMedia?.(REDUCED_MOTION);
  query?.addEventListener('change', onChange);
  return () => query?.removeEventListener('change', onChange);
}
const reducedMotionNow = () => globalThis.matchMedia?.(REDUCED_MOTION).matches ?? false;

/** True when the user asked the OS for less motion. */
export const usePrefersReducedMotion = () =>
  useSyncExternalStore(subscribeReducedMotion, reducedMotionNow, () => false);

export interface StepperOptions {
  /** Where a fresh trace starts; defaults to the last step (show the result first). */
  readonly initial?: 'first' | 'last';
  /** Changing this (e.g. new input) restarts playback on the new trace. */
  readonly resetKey?: string;
}

export interface Stepper {
  readonly index: number;
  readonly total: number;
  readonly playing: boolean;
  readonly speed: Speed;
  /** Steps per second actually used (capped at 1 under prefers-reduced-motion). */
  readonly effectiveSpeed: number;
  readonly reducedMotion: boolean;
  readonly dispatch: (action: StepperAction) => void;
}

/** Drives a step trace of `total` steps: play/pause, step, seek, speed. */
export function useStepper(total: number, options: StepperOptions = {}): Stepper {
  const { initial = 'last', resetKey = '' } = options;
  const start = initial === 'first' ? 0 : total - 1;
  const [state, dispatch] = useReducer(stepperReducer, {
    index: Math.max(0, start),
    playing: false,
    speed: 8,
    key: resetKey,
  });
  // A new trace: adjust state during render (no effect, no flash of stale state).
  if (state.key !== resetKey) dispatch({ type: 'reset', key: resetKey, index: start });

  const reducedMotion = usePrefersReducedMotion();
  const effectiveSpeed = reducedMotion ? Math.min(1, state.speed) : state.speed;

  useEffect(() => {
    if (!state.playing) return;
    const id = setInterval(() => dispatch({ type: 'tick', total }), 1000 / effectiveSpeed);
    return () => clearInterval(id);
  }, [state.playing, effectiveSpeed, total]);

  return {
    index: Math.min(state.index, Math.max(0, total - 1)),
    total,
    playing: state.playing,
    speed: state.speed,
    effectiveSpeed,
    reducedMotion,
    dispatch,
  };
}
