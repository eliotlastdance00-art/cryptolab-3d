import { expectedAttempts, meetsTarget, targetFromCompact, targetHex } from '@domain/pow';
import type { Checkpoint } from '../../checkpoints/Checkpoint';
import { message } from '../../shared/Message';

const BITS = 0x17021709;
const HASH = `${'0'.repeat(19)}218${'a'.repeat(42)}`;

export const POW_CHECKPOINTS: readonly Checkpoint[] = [
  {
    id: 'target-0x17021709',
    kind: 'bool',
    prompt: message('checkpoint.proof-of-work.target-0x17021709.prompt', {
      hash: HASH.slice(0, 24),
    }),
    truth: () => meetsTarget(HASH, targetFromCompact(BITS)),
    explain: () =>
      message('checkpoint.proof-of-work.target-0x17021709.explain', {
        target: targetHex(targetFromCompact(BITS)).slice(0, 26),
      }),
  },
  {
    id: 'expected-attempts-16',
    kind: 'number',
    prompt: message('checkpoint.proof-of-work.expected-attempts-16.prompt'),
    truth: () => expectedAttempts(16),
    explain: (truth) => message('checkpoint.proof-of-work.expected-attempts-16.explain', { truth }),
  },
];
