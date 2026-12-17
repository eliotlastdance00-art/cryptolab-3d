import { int, num, oneOf, SEED } from '../../share/schema';
import { defineLab } from '../Lab';
import { CONSENSUS_CHECKPOINTS } from './checkpoints';
import { MAX_RACE_CONFIRMATIONS, MAX_SHARE, MIN_SHARE } from './exploreConsensus';

export const CONSENSUS_LAB = defineLab({
  id: 'consensus',
  order: 5,
  status: 'available',
  section: 'cryptography',
  difficulty: 'core',
  needs: ['proof-of-work'],
  msc: '60G50', // Sums of independent random variables; random walks
  checkpoints: CONSENSUS_CHECKPOINTS,
  share: {
    mode: oneOf('race', 'math'),
    q: num(MIN_SHARE, MAX_SHARE),
    z: int(0, MAX_RACE_CONFIRMATIONS),
    seed: SEED,
  },
});
