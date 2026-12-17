import { pad, sha256, toHex } from '@domain/hashing';
import { within, type Challenge, type Checkpoint } from '../../checkpoints/Checkpoint';
import { message } from '../../shared/Message';
import { exploreAvalanche, HASH_BITS } from './exploreHashing';

const A = 'Salam, blokçeýn!';
const B = 'Salam, blokçeýn?';

export const HASHING_CHECKPOINTS: readonly Checkpoint[] = [
  {
    id: 'avalanche-bits',
    kind: 'number',
    prompt: message('checkpoint.hashing.avalanche-bits.prompt', { a: A, b: B }),
    truth: () => {
      const v = exploreAvalanche(A, B);
      return v.ok ? v.value.distance : 0;
    },
    accepts: within(HASH_BITS / 2, 20),
    explain: (truth) =>
      message('checkpoint.hashing.avalanche-bits.explain', {
        truth,
        percent: Math.round((truth / HASH_BITS) * 100),
      }),
  },
  {
    id: 'padding-blocks',
    kind: 'number',
    prompt: message('checkpoint.hashing.padding-blocks.prompt'),
    truth: () => pad(new Uint8Array(56)).length / 64,
    explain: (truth) => message('checkpoint.hashing.padding-blocks.explain', { truth }),
  },
  {
    id: 'deterministic',
    kind: 'bool',
    prompt: message('checkpoint.hashing.deterministic.prompt'),
    truth: () =>
      toHex(sha256(new TextEncoder().encode('abc'))) !==
      toHex(sha256(new TextEncoder().encode('abc'))),
    explain: () => message('checkpoint.hashing.deterministic.explain'),
  },
];

export interface AvalancheState {
  readonly a: string;
  readonly b: string;
  readonly distance: number;
}

/** True when b is a with exactly one character replaced. */
export function differsByOneCharacter(a: string, b: string): boolean {
  const x = [...a];
  const y = [...b];
  return x.length === y.length && x.filter((c, i) => c !== y[i]).length === 1;
}

export const STRONG_AVALANCHE_BITS = 140;

export const HASHING_CHALLENGE: Challenge<AvalancheState> = {
  id: 'strong-avalanche',
  goal: message('challenge.hashing.strong-avalanche.goal', { bits: STRONG_AVALANCHE_BITS }),
  check: ({ a, b, distance }) => differsByOneCharacter(a, b) && distance >= STRONG_AVALANCHE_BITS,
};
