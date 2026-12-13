import type { LabId } from '../labs/Lab';
import { CURVE_PRESETS, MAX_SCALAR } from '../labs/elliptic/exploreElliptic';
import { MAX_MESSAGE_LENGTH } from '../labs/hashing/exploreHashing';
import { MAX_NOISE } from '../labs/lattice/exploreLattice';
import { MAX_TRANSACTION_LENGTH, MAX_TRANSACTIONS } from '../labs/merkle/exploreMerkle';
import { CLOCK_MAX, CLOCK_MIN } from '../labs/modular/exploreModular';
import { MAX_EXPERIMENT_BITS, MAX_MINING_BITS, MIN_BITS } from '../labs/pow/explorePow';
import { MAX_RACE_CONFIRMATIONS, MAX_SHARE, MIN_SHARE } from '../labs/consensus/exploreConsensus';
import { bool, int, list, num, oneOf, text, type ShareSchema } from './schema';

const SEED = int(0, 2 ** 31 - 1);

/**
 * What each lab may put in a shared link. Private keys, nonces and secrets
 * are deliberately absent: a link must never leak them.
 */
export const SHARE_SCHEMAS: Record<LabId, ShareSchema> = {
  'modular-arithmetic': {
    mode: oneOf('reduce', 'power', 'inverse'),
    n: int(CLOCK_MIN, CLOCK_MAX),
    a: text(12),
    base: text(12),
    exp: text(12),
    picked: int(0, CLOCK_MAX),
  },
  hashing: { a: text(MAX_MESSAGE_LENGTH), b: text(MAX_MESSAGE_LENGTH) },
  'merkle-tree': {
    mode: oneOf('tamper', 'proof'),
    published: list(MAX_TRANSACTIONS, MAX_TRANSACTION_LENGTH),
    txs: list(MAX_TRANSACTIONS, MAX_TRANSACTION_LENGTH),
    selected: int(0, MAX_TRANSACTIONS - 1),
  },
  'proof-of-work': {
    mode: oneOf('mine', 'chain', 'stats', 'header'),
    data: text(100),
    bits: int(MIN_BITS, MAX_MINING_BITS),
    expBits: int(MIN_BITS, MAX_EXPERIMENT_BITS),
    header: text(200),
  },
  'elliptic-curves': {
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
  consensus: {
    mode: oneOf('race', 'math'),
    q: num(MIN_SHARE, MAX_SHARE),
    z: int(0, MAX_RACE_CONFIRMATIONS),
    seed: SEED,
  },
  'zero-knowledge': {
    mode: oneOf('cave', 'schnorr'),
    honest: bool,
    seed: SEED,
    space: oneOf('bit', 'full'),
  },
  'post-quantum': {
    mode: oneOf('lattice', 'lwe'),
    seed: SEED,
    noise: int(0, MAX_NOISE),
  },
};
