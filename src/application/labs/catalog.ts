import { MODULAR_LAB } from './modular/manifest';
import { HASHING_LAB } from './hashing/manifest';
import { MERKLE_LAB } from './merkle/manifest';
import { ELLIPTIC_LAB } from './elliptic/manifest';
import { POW_LAB } from './pow/manifest';
import { CONSENSUS_LAB } from './consensus/manifest';
import { HUNTER_LAB } from './hunter/manifest';
import { DIGITS_LAB } from './digits/manifest';
import { PI_LAB } from './pi/manifest';
import { ZK_LAB } from './zk/manifest';
import { LATTICE_LAB } from './lattice/manifest';
import type { LabManifest } from './Lab';

/**
 * The registry: one line per lab. Everything else about a lab (questions, shared
 * link, view, words) is looked up by its id, so no other shared file changes.
 */
const REGISTRY = [
  HUNTER_LAB,
  DIGITS_LAB,
  PI_LAB,
  MODULAR_LAB,
  HASHING_LAB,
  MERKLE_LAB,
  POW_LAB,
  CONSENSUS_LAB,
  ELLIPTIC_LAB,
  ZK_LAB,
  LATTICE_LAB,
] as const;

export type LabId = (typeof REGISTRY)[number]['id'];
export type Lab = LabManifest<LabId, LabId>;

/** A lab that needs an unknown lab does not compile here. */
export const LABS: readonly Lab[] = REGISTRY;

const BY_ID = Object.fromEntries(LABS.map((lab) => [lab.id, lab])) as Readonly<Record<LabId, Lab>>;

export const labById = (id: LabId): Lab => BY_ID[id];
