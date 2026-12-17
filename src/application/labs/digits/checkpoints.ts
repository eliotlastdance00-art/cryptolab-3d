import { within, type Checkpoint } from '../../checkpoints/Checkpoint';
import { message } from '../../shared/Message';
import { computeDigits, searchDigits } from './digits';
import { compareMethods } from './methods';

const machinDecimals = (terms: number) =>
  compareMethods(terms).find(({ method }) => method === 'machin')?.correct ?? 0;

const sixNines = () => searchDigits(computeDigits('machin', 1_000), '999999');

export const DIGITS_CHECKPOINTS: readonly Checkpoint[] = [
  {
    id: 'machin-ten-terms',
    kind: 'number',
    prompt: message('checkpoint.digits-of-pi.machin-ten-terms.prompt'),
    truth: () => machinDecimals(10),
    accepts: (answer, truth) => within(truth, 2)(answer),
    explain: (truth) => message('checkpoint.digits-of-pi.machin-ten-terms.explain', { truth }),
  },
  {
    id: 'six-nines',
    kind: 'bool',
    prompt: message('checkpoint.digits-of-pi.six-nines.prompt'),
    truth: () => sixNines() !== undefined,
    explain: () => message('checkpoint.digits-of-pi.six-nines.explain', { at: sixNines() ?? 0 }),
  },
];
