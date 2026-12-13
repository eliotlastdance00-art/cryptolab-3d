import type { Lab } from './Lab';

/** Single source of truth for the labs shown in the app. Flip `status` when a lab ships. */
export const LABS: readonly Lab[] = [
  {
    id: 'modular-arithmetic',
    order: 1,
    phase: 1,
    status: 'available',
  },
  {
    id: 'hashing',
    order: 2,
    phase: 1,
    status: 'available',
  },
  {
    id: 'merkle-tree',
    order: 3,
    phase: 1,
    status: 'available',
  },
  {
    id: 'elliptic-curves',
    order: 4,
    phase: 1,
    status: 'available',
  },
  {
    id: 'proof-of-work',
    order: 5,
    phase: 2,
    status: 'available',
  },
  {
    id: 'consensus',
    order: 6,
    phase: 2,
    status: 'available',
  },
  {
    id: 'zero-knowledge',
    order: 7,
    phase: 2,
    status: 'available',
  },
  {
    id: 'post-quantum',
    order: 8,
    phase: 2,
    status: 'available',
  },
];
