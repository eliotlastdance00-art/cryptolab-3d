import { int, oneOf, text } from '../../share/schema';
import { defineLab } from '../Lab';
import { POW_CHECKPOINTS } from './checkpoints';
import { MAX_EXPERIMENT_BITS, MAX_MINING_BITS, MIN_BITS } from './explorePow';

export const POW_LAB = defineLab({
  id: 'proof-of-work',
  order: 4,
  status: 'available',
  section: 'cryptography',
  difficulty: 'core',
  needs: ['hashing'],
  msc: '60E05', // Probability distributions: general theory
  checkpoints: POW_CHECKPOINTS,
  share: {
    mode: oneOf('mine', 'chain', 'stats', 'header'),
    data: text(100),
    bits: int(MIN_BITS, MAX_MINING_BITS),
    expBits: int(MIN_BITS, MAX_EXPERIMENT_BITS),
    header: text(200),
  },
});
