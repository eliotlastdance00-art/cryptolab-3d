import { int, text } from '../../share/schema';
import { defineLab } from '../Lab';
import { HUNTER_CHECKPOINTS } from './checkpoints';
import { HUNTER_CLAIMS } from './claims';

export const HUNTER_LAB = defineLab({
  id: 'counterexample-hunter',
  order: 1,
  status: 'available',
  section: 'logic',
  difficulty: 'intro',
  needs: [],
  msc: '97E50', // Reasoning and proving in the mathematics classroom
  checkpoints: HUNTER_CHECKPOINTS,
  share: {
    claim: int(1, HUNTER_CLAIMS.length),
    n: text(40),
  },
});
