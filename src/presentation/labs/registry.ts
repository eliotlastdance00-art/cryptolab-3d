import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { LabId } from '@application/index';

/** Maps a lab id to its (lazily loaded) interactive view. Add an entry when a lab ships. */
export const LAB_VIEWS: Partial<Record<LabId, LazyExoticComponent<ComponentType>>> = {
  'modular-arithmetic': lazy(() => import('./modular/ModularArithmeticLab')),
  hashing: lazy(() => import('./hashing/HashingLab')),
  'merkle-tree': lazy(() => import('./merkle/MerkleLab')),
  'elliptic-curves': lazy(() => import('./elliptic/EllipticLab')),
  'proof-of-work': lazy(() => import('./pow/PowLab')),
  consensus: lazy(() => import('./consensus/ConsensusLab')),
  'zero-knowledge': lazy(() => import('./zk/ZkLab')),
  'post-quantum': lazy(() => import('./lattice/LatticeLab')),
};
