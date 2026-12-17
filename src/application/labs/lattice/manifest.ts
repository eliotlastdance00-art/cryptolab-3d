import { int, oneOf, SEED } from '../../share/schema';
import { defineLab } from '../Lab';
import { LATTICE_CHECKPOINTS } from './checkpoints';
import { MAX_NOISE } from './exploreLattice';

export const LATTICE_LAB = defineLab({
  id: 'post-quantum',
  order: 8,
  status: 'available',
  section: 'cryptography',
  difficulty: 'deep',
  needs: ['modular-arithmetic'],
  msc: '11H06', // Lattices and convex bodies (number-theoretic aspects)
  checkpoints: LATTICE_CHECKPOINTS,
  share: {
    mode: oneOf('lattice', 'lwe'),
    seed: SEED,
    noise: int(0, MAX_NOISE),
  },
});
