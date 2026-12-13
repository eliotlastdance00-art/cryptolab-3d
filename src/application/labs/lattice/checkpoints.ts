import { hadamardRatio } from '@domain/lattice';
import type { Checkpoint } from '../../checkpoints/Checkpoint';
import { BAD_BASIS, GOOD_BASIS, linearAttack, lweSetup } from './exploreLattice';

export const LATTICE_CHECKPOINTS: readonly Checkpoint[] = [
  {
    id: 'good-basis',
    kind: 'choice',
    prompt:
      'Şol bir gözenegiň iki bazisi bar. Haýsysy bilen Babai usuly iň ýakyn nokady ygtybarly tapýar?',
    choices: [
      { id: 'good', label: 'Gysga, takmynan perpendikulýar bazis' },
      { id: 'bad', label: 'Uzyn, biri-birine ýakyn ugurly bazis' },
    ],
    truth: () => (hadamardRatio(GOOD_BASIS) > hadamardRatio(BAD_BASIS) ? 'good' : 'bad'),
    explain: () =>
      `Gysga bazis: Hadamard koeffisiýenti ${hadamardRatio(GOOD_BASIS).toFixed(2)}, uzyn bazisde ${hadamardRatio(BAD_BASIS).toFixed(2)} (1 = doly perpendikulýar). Gizlin açar gowy bazis, açyk açar bolsa erbet bazis.`,
  },
  {
    id: 'lwe-without-noise',
    kind: 'bool',
    prompt:
      'LWE-de goşulan ýalňyş (ses) nol bolsa, hüjümçi gizlin açary adaty çyzykly algebra bilen tapyp bilermi?',
    truth: () => {
      const setup = lweSetup(0, 1);
      return setup.ok && linearAttack(setup.value).success;
    },
    explain: () =>
      'Hawa: ses bolmasa A·s = b adaty deňlemeler ulgamy, Gauss usuly ony derrew çözýär. Kiçijik ses goşulanda mesele kwant kompýuterine hem kyn bolýar.',
  },
];
