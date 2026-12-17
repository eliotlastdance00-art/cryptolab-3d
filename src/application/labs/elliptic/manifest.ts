import { int, oneOf, text } from '../../share/schema';
import { defineLab } from '../Lab';
import { ELLIPTIC_CHECKPOINTS } from './checkpoints';
import { CURVE_PRESETS, MAX_SCALAR } from './exploreElliptic';

export const ELLIPTIC_LAB = defineLab({
  id: 'elliptic-curves',
  order: 6,
  status: 'available',
  section: 'cryptography',
  difficulty: 'deep',
  needs: ['modular-arithmetic', 'hashing'],
  msc: '14H52', // Elliptic curves
  checkpoints: ELLIPTIC_CHECKPOINTS,
  share: {
    mode: oneOf('points', 'add', 'scalar', 'ecdsa'),
    preset: oneOf(...CURVE_PRESETS.map((c) => c.id)),
    view: oneOf('flat', 'torus'),
    p: int(0, 500),
    q: int(0, 500),
    g: int(0, 500),
    k: int(1, MAX_SCALAR),
    message: text(100),
    checked: text(100),
  },
});
