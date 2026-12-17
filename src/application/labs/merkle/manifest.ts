import { int, list, oneOf } from '../../share/schema';
import { defineLab } from '../Lab';
import { MERKLE_CHECKPOINTS } from './checkpoints';
import { MAX_TRANSACTION_LENGTH, MAX_TRANSACTIONS } from './exploreMerkle';

export const MERKLE_LAB = defineLab({
  id: 'merkle-tree',
  order: 3,
  status: 'available',
  section: 'cryptography',
  difficulty: 'core',
  needs: ['hashing'],
  msc: '68P05', // Data structures
  checkpoints: MERKLE_CHECKPOINTS,
  share: {
    mode: oneOf('tamper', 'proof'),
    published: list(MAX_TRANSACTIONS, MAX_TRANSACTION_LENGTH),
    txs: list(MAX_TRANSACTIONS, MAX_TRANSACTION_LENGTH),
    selected: int(0, MAX_TRANSACTIONS - 1),
  },
});
