import { bool, oneOf, SEED } from '../../share/schema';
import { defineLab } from '../Lab';
import { ZK_CHECKPOINTS } from './checkpoints';

export const ZK_LAB = defineLab({
  id: 'zero-knowledge',
  order: 7,
  status: 'available',
  section: 'cryptography',
  difficulty: 'deep',
  needs: ['modular-arithmetic'],
  msc: '94A60', // Cryptography
  checkpoints: ZK_CHECKPOINTS,
  share: {
    mode: oneOf('cave', 'schnorr'),
    honest: bool,
    seed: SEED,
    space: oneOf('bit', 'full'),
  },
});
