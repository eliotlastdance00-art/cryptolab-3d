import { catchUpProbability, nakamotoProbability } from '@domain/consensus';
import type { Checkpoint } from '../../checkpoints/Checkpoint';
import { message } from '../../shared/Message';

const percent = (p: number) => `${(p * 100).toPrecision(3)}%`;

export const CONSENSUS_CHECKPOINTS: readonly Checkpoint[] = [
  {
    id: 'six-confirmations',
    kind: 'bool',
    prompt: message('checkpoint.consensus.six-confirmations.prompt'),
    truth: () => nakamotoProbability(0.1, 6) < 0.001,
    explain: () =>
      message('checkpoint.consensus.six-confirmations.explain', {
        chance: percent(nakamotoProbability(0.1, 6)),
      }),
  },
  {
    id: 'majority-wins',
    kind: 'bool',
    prompt: message('checkpoint.consensus.majority-wins.prompt'),
    truth: () => catchUpProbability(0.5, 100) === 1,
    explain: () => message('checkpoint.consensus.majority-wins.explain'),
  },
];
