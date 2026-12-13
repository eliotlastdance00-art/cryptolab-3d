import type { LabId } from '../labs/Lab';
import { CONSENSUS_CHECKPOINTS } from '../labs/consensus/checkpoints';
import { ELLIPTIC_CHECKPOINTS } from '../labs/elliptic/checkpoints';
import { HASHING_CHECKPOINTS } from '../labs/hashing/checkpoints';
import { LATTICE_CHECKPOINTS } from '../labs/lattice/checkpoints';
import { MERKLE_CHECKPOINTS } from '../labs/merkle/checkpoints';
import { MODULAR_CHECKPOINTS } from '../labs/modular/checkpoints';
import { POW_CHECKPOINTS } from '../labs/pow/checkpoints';
import { ZK_CHECKPOINTS } from '../labs/zk/checkpoints';
import type { Checkpoint } from './Checkpoint';

/** Every lab must declare its checkpoints: a missing lab is a type error. */
const CHECKPOINTS: Record<LabId, readonly Checkpoint[]> = {
  'modular-arithmetic': MODULAR_CHECKPOINTS,
  hashing: HASHING_CHECKPOINTS,
  'merkle-tree': MERKLE_CHECKPOINTS,
  'proof-of-work': POW_CHECKPOINTS,
  'elliptic-curves': ELLIPTIC_CHECKPOINTS,
  consensus: CONSENSUS_CHECKPOINTS,
  'zero-knowledge': ZK_CHECKPOINTS,
  'post-quantum': LATTICE_CHECKPOINTS,
};

export const checkpointsFor = (lab: LabId): readonly Checkpoint[] => CHECKPOINTS[lab];
