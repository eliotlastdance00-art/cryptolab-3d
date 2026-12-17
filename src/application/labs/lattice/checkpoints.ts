import { hadamardRatio } from '@domain/lattice';
import type { Checkpoint } from '../../checkpoints/Checkpoint';
import { message } from '../../shared/Message';
import { BAD_BASIS, GOOD_BASIS, linearAttack, lweSetup } from './exploreLattice';

export const LATTICE_CHECKPOINTS: readonly Checkpoint[] = [
  {
    id: 'good-basis',
    kind: 'choice',
    prompt: message('checkpoint.post-quantum.good-basis.prompt'),
    choices: [
      { id: 'good', label: message('checkpoint.post-quantum.good-basis.choice.good') },
      { id: 'bad', label: message('checkpoint.post-quantum.good-basis.choice.bad') },
    ],
    truth: () => (hadamardRatio(GOOD_BASIS) > hadamardRatio(BAD_BASIS) ? 'good' : 'bad'),
    explain: () =>
      message('checkpoint.post-quantum.good-basis.explain', {
        good: hadamardRatio(GOOD_BASIS).toFixed(2),
        bad: hadamardRatio(BAD_BASIS).toFixed(2),
      }),
  },
  {
    id: 'lwe-without-noise',
    kind: 'bool',
    prompt: message('checkpoint.post-quantum.lwe-without-noise.prompt'),
    truth: () => {
      const setup = lweSetup(0, 1);
      return setup.ok && linearAttack(setup.value).success;
    },
    explain: () => message('checkpoint.post-quantum.lwe-without-noise.explain'),
  },
];
