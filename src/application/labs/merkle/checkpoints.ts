import { buildTree, inclusionProof } from '@domain/merkle';
import type { Checkpoint } from '../../checkpoints/Checkpoint';
import { message } from '../../shared/Message';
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
    prompt: message('checkpoint.merkle-tree.tamper-root.prompt'),
    truth: () => rootOf(TXS) === rootOf(TXS.map((t, i) => (i === 2 ? t.replace('1', '9') : t))),
    explain: () => message('checkpoint.merkle-tree.tamper-root.explain'),
  },
  {
    id: 'proof-length',
    kind: 'number',
    prompt: message('checkpoint.merkle-tree.proof-length.prompt'),
    truth: () =>
      inclusionProof(buildTree(Array.from({ length: 8 }, (_, i) => encode(`tx${i}`))), 0).length,
    explain: (truth) => message('checkpoint.merkle-tree.proof-length.explain', { truth }),
  },
];
