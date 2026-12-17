import { int, oneOf } from '../../share/schema';
import { defineLab } from '../Lab';
import { PI_CHECKPOINTS } from './checkpoints';
import { MAX_SIZE, MAX_SQUASH, MIN_SIZE, MIN_SQUASH, OTHER_SHAPES } from './measure';
import { PI_PARTS } from './parts';
import { MAX_REACH, MIN_REACH, SURFACES } from './surface';

export const PI_LAB = defineLab({
  id: 'why-pi-is-constant',
  order: 1,
  status: 'available',
  section: 'shapes',
  difficulty: 'core',
  needs: [],
  msc: '51M25', // Length, area and volume in real or complex geometry
  checkpoints: PI_CHECKPOINTS,
  share: {
    part: oneOf(...PI_PARTS),
    size: int(MIN_SIZE, MAX_SIZE),
    shape: oneOf(...OTHER_SHAPES),
    squash: int(MIN_SQUASH, MAX_SQUASH),
    surface: oneOf(...SURFACES),
    reach: int(MIN_REACH, MAX_REACH),
  },
});
