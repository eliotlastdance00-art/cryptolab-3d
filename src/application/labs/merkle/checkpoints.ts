import { buildTree, inclusionProof } from '@domain/merkle';
import type { Checkpoint } from '../../checkpoints/Checkpoint';
import { exploreMerkle } from './exploreMerkle';

const TXS = ['Aýna → Merdan: 5', 'Merdan → Gülşat: 2', 'Gülşat → Döwlet: 1', 'Döwlet → Aýna: 3'];
const rootOf = (txs: readonly string[]) => {
  const v = exploreMerkle(txs);
  return v.ok ? v.value.root : '';
};
const encode = (s: string) => new TextEncoder().encode(s);

export const MERKLE_CHECKPOINTS: readonly Checkpoint[] = [
  {
    id: 'tamper-root',
    kind: 'bool',
    prompt:
      '4 geleşikli blokda 3-nji geleşikde 1 sany 9 bilen çalşylsa, köne Merkle kök henizem dogry bolarmy?',
    truth: () => rootOf(TXS) === rootOf(TXS.map((t, i) => (i === 2 ? t.replace('1', '9') : t))),
    explain: () =>
      'Ýok: ýapragyň hash-y üýtgeýär, ol hem öz ýoly boýunça köke çenli ähli hash-lary üýtgedýär. Blok sözbaşysyndaky kök şonuň üçin ähli geleşikleri gorap saklaýar.',
  },
  {
    id: 'proof-length',
    kind: 'number',
    prompt:
      '8 geleşikli agaçda bir geleşigiň blokda bardygyny subut etmek (inclusion proof) üçin näçe hash gerek?',
    truth: () =>
      inclusionProof(buildTree(Array.from({ length: 8 }, (_, i) => encode(`tx${i}`))), 0).length,
    explain: (t) =>
      `${t} hash: her derejede bir dogan düwün, log₂(8) = 3. 4000 geleşikli blokda hem bary-ýogy 12 hash ýeterlik, ýeňil (SPV) gapjyklar şeýle işleýär.`,
  },
];
