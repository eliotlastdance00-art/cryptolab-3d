import type { KeyboardEvent, ReactNode } from 'react';
import { SPEEDS, type Speed } from './stepperReducer';
import type { Stepper } from './useStepper';

interface Props {
  readonly stepper: Stepper;
  /** Accessible name of the scrubber (e.g. "Raund"). */
  readonly scrubLabel: string;
  /** Words for the current step: shown, and announced when paused. */
  readonly caption: ReactNode;
  /** Plain-text version of the caption for screen readers. */
  readonly announcement: string;
}

const KEYS: Record<string, (s: Stepper) => void> = {
  ArrowLeft: (s) => s.dispatch({ type: 'prev' }),
  ArrowRight: (s) => s.dispatch({ type: 'next', total: s.total }),
  ' ': (s) => s.dispatch({ type: 'toggle', total: s.total }),
  Home: (s) => s.dispatch({ type: 'first' }),
  End: (s) => s.dispatch({ type: 'last', total: s.total }),
};

/**
 * Step-through controls for any trace: ⏮ ◀ ▶/❚❚ ▶ ⏭, a scrubber and a speed
 * picker. Keyboard (when focus is inside): ←/→ step, Space play/pause,
 * Home/End. Each step is announced through a polite live region.
 */
export function StepThrough({ stepper, scrubLabel, caption, announcement }: Props) {
  const { index, total, playing, speed, reducedMotion, dispatch } = stepper;
  const atStart = index === 0;
  const atEnd = index >= total - 1;

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const handler = KEYS[e.key];
    // Native controls keep their own keys (the range input already steps with arrows).
    if (!handler || e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement)
      return;
    if (e.key === ' ' && e.target instanceof HTMLButtonElement) return;
    e.preventDefault();
    handler(stepper);
  }

  return (
    <div
      className="step-through"
      role="group"
      aria-label={`${scrubLabel}: ädim-ädim`}
      tabIndex={0}
      onKeyDown={onKeyDown}
    >
      <p className="step-caption">{caption}</p>
      <input
        type="range"
        min={0}
        max={Math.max(0, total - 1)}
        value={index}
        aria-label={scrubLabel}
        aria-valuetext={announcement}
        onChange={(e) => dispatch({ type: 'seek', index: Number(e.target.value), total })}
      />
      <div className="stepper">
        <button aria-label="Başyna" disabled={atStart} onClick={() => dispatch({ type: 'first' })}>
          ⏮
        </button>
        <button
          aria-label="Öňki ädim"
          disabled={atStart}
          onClick={() => dispatch({ type: 'prev' })}
        >
          ◀
        </button>
        <button
          className="play"
          aria-pressed={playing}
          disabled={total < 2}
          onClick={() => dispatch({ type: 'toggle', total })}
        >
          {playing ? '❚❚ Sakla' : '▶ Oýnat'}
        </button>
        <button
          aria-label="Indiki ädim"
          disabled={atEnd}
          onClick={() => dispatch({ type: 'next', total })}
        >
          ▶
        </button>
        <button
          aria-label="Soňuna"
          disabled={atEnd}
          onClick={() => dispatch({ type: 'last', total })}
        >
          ⏭
        </button>
        <label className="speed">
          <span>Tizlik</span>
          <select
            value={speed}
            onChange={(e) => dispatch({ type: 'speed', speed: Number(e.target.value) as Speed })}
          >
            {SPEEDS.map((s) => (
              <option key={s} value={s}>
                {s}×
              </option>
            ))}
          </select>
        </label>
        <span className="muted step-count">
          {index + 1} / {total}
        </span>
      </div>
      {reducedMotion && (
        <p className="muted">
          Az hereket sazlamasy: oýnatmak sekuntda bir ädim bilen çäklendirildi.
        </p>
      )}
      {/* Announce only when paused: reading every frame of playback would be noise. */}
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {playing ? '' : announcement}
      </p>
    </div>
  );
}
