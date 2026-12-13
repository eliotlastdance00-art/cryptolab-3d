import { catchUpProbability, nakamotoProbability } from '@domain/consensus';
import type { Checkpoint } from '../../checkpoints/Checkpoint';

const percent = (p: number) => `${(p * 100).toPrecision(3)}%`;

export const CONSENSUS_CHECKPOINTS: readonly Checkpoint[] = [
  {
    id: 'six-confirmations',
    kind: 'bool',
    prompt:
      'Hüjümçiniň hasaplaýyş güýji 10%, alyjy 6 tassyklama garaşýar. Hüjümiň üstünlik ähtimallygy 0.1%-den azmy?',
    truth: () => nakamotoProbability(0.1, 6) < 0.001,
    explain: () =>
      `Hawa: Nakamoto formulasy boýunça ${percent(nakamotoProbability(0.1, 6))}. "6 tassyklama" düzgüni şu hasapdan gelýär.`,
  },
  {
    id: 'majority-wins',
    kind: 'bool',
    prompt:
      'Hüjümçiniň güýji 50% bolsa, tassyklamalaryň sany näçe köp bolsa-da, ol irde-giçde ýetip gelip bilýärmi?',
    truth: () => catchUpProbability(0.5, 100) === 1,
    explain: () =>
      'Hawa: q ≥ 50% bolanda ýetip gelmek ähtimallygy 1. Tassyklamalar diňe azlyk hüjümçä garşy goraýar, şonuň üçin oňa "51% hüjüm" diýilýär.',
  },
];
