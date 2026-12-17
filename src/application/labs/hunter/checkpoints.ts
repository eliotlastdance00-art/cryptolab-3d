import { chordRegions } from '@domain/counting';
import { eulerPolynomial, isPrime } from '@domain/numbers';
import type { Checkpoint } from '../../checkpoints/Checkpoint';
import { message } from '../../shared/Message';

export const HUNTER_CHECKPOINTS: readonly Checkpoint[] = [
  {
    id: 'regions-7',
    kind: 'number',
    prompt: message('checkpoint.counterexample-hunter.regions-7.prompt'),
    truth: () => chordRegions(7),
    explain: (truth) => message('checkpoint.counterexample-hunter.regions-7.explain', { truth }),
  },
  {
    id: 'euler-41',
    kind: 'bool',
    prompt: message('checkpoint.counterexample-hunter.euler-41.prompt'),
    truth: () => isPrime(eulerPolynomial(41n)),
    explain: () =>
      message('checkpoint.counterexample-hunter.euler-41.explain', {
        value: eulerPolynomial(41n),
      }),
  },
];
