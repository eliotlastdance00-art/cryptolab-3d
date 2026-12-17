import { mod, modInverse, modPow } from '@domain/modular';
import type { Checkpoint } from '../../checkpoints/Checkpoint';
import { message } from '../../shared/Message';

export const MODULAR_CHECKPOINTS: readonly Checkpoint[] = [
  {
    id: 'reduce-47-12',
    kind: 'number',
    prompt: message('checkpoint.modular-arithmetic.reduce-47-12.prompt'),
    truth: () => Number(mod(47n, 12n)),
    explain: (truth) => message('checkpoint.modular-arithmetic.reduce-47-12.explain', { truth }),
  },
  {
    id: 'inverse-3-11',
    kind: 'number',
    prompt: message('checkpoint.modular-arithmetic.inverse-3-11.prompt'),
    truth: () => Number(modInverse(3n, 11n) ?? -1n),
    explain: (truth) =>
      message('checkpoint.modular-arithmetic.inverse-3-11.explain', { truth, product: 3 * truth }),
  },
  {
    id: 'power-2-10-7',
    kind: 'number',
    prompt: message('checkpoint.modular-arithmetic.power-2-10-7.prompt'),
    truth: () => Number(modPow(2n, 10n, 7n)),
    explain: (truth) => message('checkpoint.modular-arithmetic.power-2-10-7.explain', { truth }),
  },
];
