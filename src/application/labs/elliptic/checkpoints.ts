import type { Challenge, Checkpoint } from '../../checkpoints/Checkpoint';
import { message } from '../../shared/Message';
import { exploreCurve, exploreScalar, type PlainPoint } from './exploreElliptic';

const PRESET = 'paar-17';

export const ELLIPTIC_CHECKPOINTS: readonly Checkpoint[] = [
  {
    id: 'point-count-17',
    kind: 'number',
    prompt: message('checkpoint.elliptic-curves.point-count-17.prompt'),
    truth: () => {
      const v = exploreCurve(PRESET);
      return v.ok ? v.value.order : 0;
    },
    explain: (truth) => message('checkpoint.elliptic-curves.point-count-17.explain', { truth }),
  },
  {
    id: 'double-and-add-13',
    kind: 'number',
    prompt: message('checkpoint.elliptic-curves.double-and-add-13.prompt'),
    truth: () => {
      const v = exploreScalar(PRESET, 0, 13);
      return v.ok ? v.value.trace.filter((s) => s.labelKey === 'ec.add').length : 0;
    },
    explain: (truth) => message('checkpoint.elliptic-curves.double-and-add-13.explain', { truth }),
  },
];

export interface ScalarState {
  readonly k: number;
  /** k·G; null is the point at infinity 𝒪. */
  readonly result: PlainPoint;
}

export const ELLIPTIC_CHALLENGE: Challenge<ScalarState> = {
  id: 'reach-infinity',
  goal: message('challenge.elliptic-curves.reach-infinity.goal'),
  check: ({ k, result }) => k >= 1 && result === null,
};
