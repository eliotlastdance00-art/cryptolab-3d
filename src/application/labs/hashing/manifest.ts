import { text } from '../../share/schema';
import { defineLab } from '../Lab';
import { HASHING_CHECKPOINTS } from './checkpoints';
import { MAX_MESSAGE_LENGTH } from './exploreHashing';

export const HASHING_LAB = defineLab({
  id: 'hashing',
  order: 2,
  status: 'available',
  section: 'cryptography',
  difficulty: 'intro',
  needs: [],
  msc: '94A60', // Cryptography
  checkpoints: HASHING_CHECKPOINTS,
  share: {
    a: text(MAX_MESSAGE_LENGTH),
    b: text(MAX_MESSAGE_LENGTH),
  },
});
