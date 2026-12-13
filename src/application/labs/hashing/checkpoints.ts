import { pad, sha256, toHex } from '@domain/hashing';
import { within, type Challenge, type Checkpoint } from '../../checkpoints/Checkpoint';
import { exploreAvalanche, HASH_BITS } from './exploreHashing';

const A = 'Salam, blokçeýn!';
const B = 'Salam, blokçeýn?';

export const HASHING_CHECKPOINTS: readonly Checkpoint[] = [
  {
    id: 'avalanche-bits',
    kind: 'number',
    prompt: `"${A}" we "${B}" diňe soňky harpda tapawutlanýar. SHA-256 hash-larynyň 256 bitinden näçesi üýtgär? (±20 kabul edilýär)`,
    truth: () => {
      const v = exploreAvalanche(A, B);
      return v.ok ? v.value.distance : 0;
    },
    accepts: within(HASH_BITS / 2, 20),
    explain: (t) =>
      `Hakykatda ${t} bit üýtgedi (${Math.round((t / HASH_BITS) * 100)}%). Gowy hash funksiýasynda her bit 50% ähtimallyk bilen üýtgeýär (lawina effekti), şonuň üçin 128 ± 20, ýagny 108–148 aralygy dogry hasaplanýar.`,
  },
  {
    id: 'padding-blocks',
    kind: 'number',
    prompt: '56 baýtlyk habar padding-den soň näçe sany 64 baýtlyk blok bolýar?',
    truth: () => pad(new Uint8Array(56)).length / 64,
    explain: (t) =>
      `${t} blok: 0x80 baýty we 8 baýtlyk uzynlyk goşulýar, 56 + 1 + 8 = 65 > 64. 55 baýta çenli habar bir bloga sygýar.`,
  },
  {
    id: 'deterministic',
    kind: 'bool',
    prompt: 'Şol bir "abc" habaryň SHA-256-sy iki gezek hasaplananda dürli netije berip bilermi?',
    truth: () =>
      toHex(sha256(new TextEncoder().encode('abc'))) !==
      toHex(sha256(new TextEncoder().encode('abc'))),
    explain: () =>
      'Ýok: hash kesgitli funksiýa, şol bir giriş hemişe şol bir netijäni berýär. Şonuň üçin her bir node bloky özbaşdak barlap bilýär.',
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
  goal: `Diňe bir harpy tapawutly iki habar tapyň, hash-lary ${STRONG_AVALANCHE_BITS} ýa-da has köp bit tapawutlansyn.`,
  check: ({ a, b, distance }) => differsByOneCharacter(a, b) && distance >= STRONG_AVALANCHE_BITS,
};
