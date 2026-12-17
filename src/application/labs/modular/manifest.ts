import { int, oneOf, text } from '../../share/schema';
import { defineLab } from '../Lab';
import { MODULAR_CHECKPOINTS } from './checkpoints';
import { CLOCK_MAX, CLOCK_MIN } from './exploreModular';

export const MODULAR_LAB = defineLab({
  id: 'modular-arithmetic',
  order: 1,
  status: 'available',
  section: 'cryptography',
  difficulty: 'intro',
  needs: [],
  msc: '11A07', // Congruences; primitive roots; residue systems
  checkpoints: MODULAR_CHECKPOINTS,
  share: {
    mode: oneOf('reduce', 'power', 'inverse'),
    n: int(CLOCK_MIN, CLOCK_MAX),
    a: text(12),
    base: text(12),
    exp: text(12),
    picked: int(0, CLOCK_MAX),
  },
});
