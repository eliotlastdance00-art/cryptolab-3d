import type { Challenge, Checkpoint } from '../../checkpoints/Checkpoint';
import { exploreCurve, exploreScalar, type PlainPoint } from './exploreElliptic';

const PRESET = 'paar-17';

export const ELLIPTIC_CHECKPOINTS: readonly Checkpoint[] = [
  {
    id: 'point-count-17',
    kind: 'number',
    prompt: 'y² = x³ + 2x + 2 (mod 17) egrisinde näçe nokat bar (𝒪 hem goşmak bilen)?',
    truth: () => {
      const v = exploreCurve(PRESET);
      return v.ok ? v.value.order : 0;
    },
    explain: (t) =>
      `${t} nokat. Hasse teoremasy: nokatlaryň sany p + 1 ± 2√p aralygynda, ýagny 10…26. Bitcoin-iň secp256k1 egrisinde bu san ≈ 2²⁵⁶.`,
  },
  {
    id: 'double-and-add-13',
    kind: 'number',
    prompt: 'k = 13 = 1101₂. "Iki esse we goş" usuly näçe gezek +G goşmagy ýerine ýetirýär?',
    truth: () => {
      const v = exploreScalar(PRESET, 0, 13);
      return v.ok ? v.value.trace.filter((s) => s.labelKey === 'ec.add').length : 0;
    },
    explain: (t) =>
      `${t} gezek: k-nyň ikilik ýazgysyndaky her 1 biti üçin bir goşmak. 256 bitli açar üçin hem bary-ýogy ≈256 iki esse we ≈128 goşmak gerek, şonuň üçin d·G çalt.`,
  },
];

export interface ScalarState {
  readonly k: number;
  /** k·G; null is the point at infinity 𝒪. */
  readonly result: PlainPoint;
}

export const ELLIPTIC_CHALLENGE: Challenge<ScalarState> = {
  id: 'reach-infinity',
  goal: 'k·G = 𝒪 bolar ýaly k ≥ 1 tapyň. Ol san G-niň tertibi.',
  check: ({ k, result }) => k >= 1 && result === null,
};
