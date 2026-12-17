import { bool, int, oneOf } from '../../share/schema';
import { defineLab } from '../Lab';
import { DIGITS_CHECKPOINTS } from './checkpoints';
import { DIGIT_SIZES, MAX_SKIPPED_TERM, MIN_SKIPPED_TERM } from './digits';
import { MAX_DOUBLINGS, MAX_STEPS } from './methods';
import { DIGIT_PARTS } from './parts';

export const DIGITS_LAB = defineLab({
  id: 'digits-of-pi',
  order: 1,
  status: 'available',
  section: 'numbers',
  difficulty: 'core',
  needs: ['why-pi-is-constant'],
  msc: '11Y60', // Evaluation of number-theoretic constants
  checkpoints: DIGITS_CHECKPOINTS,
  // The run a learner searches for may be a birthday, so it never enters a link.
  share: {
    part: oneOf(...DIGIT_PARTS),
    doublings: int(0, MAX_DOUBLINGS),
    floats: int(0, MAX_DOUBLINGS),
    steps: int(1, MAX_STEPS),
    size: oneOf(...DIGIT_SIZES.map(String)),
    mistake: bool,
    skipped: int(MIN_SKIPPED_TERM, MAX_SKIPPED_TERM),
  },
});
