import { expectedAttempts, meetsTarget, targetFromCompact, targetHex } from '@domain/pow';
import type { Checkpoint } from '../../checkpoints/Checkpoint';

const BITS = 0x17021709;
const HASH = `${'0'.repeat(19)}218${'a'.repeat(42)}`;

export const POW_CHECKPOINTS: readonly Checkpoint[] = [
  {
    id: 'target-0x17021709',
    kind: 'bool',
    prompt: `Blok hash-y ${HASH.slice(0, 24)}…, nBits = 0x17021709. Bu hash target-dan kiçimi ýa-da deňmi, ýagny blok dogrumy?`,
    truth: () => meetsTarget(HASH, targetFromCompact(BITS)),
    explain: () =>
      `Ýok. target = 0x021709 · 256^(0x17 − 3) = ${targetHex(targetFromCompact(BITS)).slice(0, 26)}…. Ikisinde hem 19 nol bar, ýöne 218 > 217. Düzgün "hash ≤ target", nollary sanamak diňe takmynan baha.`,
  },
  {
    id: 'expected-attempts-16',
    kind: 'number',
    prompt:
      'Kynlyk 16 bit bolsa (hash-yň ilkinji 16 biti nol bolmaly), ortaça näçe synanyşyk gerek?',
    truth: () => expectedAttempts(16),
    explain: (t) =>
      `${t.toLocaleString('en-US')} = 2¹⁶: her synanyşyk 1/2¹⁶ ähtimallyk bilen üstünlikli. Her goşmaça bit işi iki esse köpeldýär.`,
  },
];
