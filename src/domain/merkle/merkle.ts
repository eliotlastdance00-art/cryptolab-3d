import { bytesEqual, concatBytes } from '../hashing/bits';
import { sha256 } from '../hashing/sha256';
import { defined, invariant } from '../shared/DomainError';

/**
 * Merkle tree as specified by RFC 6962 (Certificate Transparency):
 *   leaf  = SHA-256(0x00 ‖ data)
 *   node  = SHA-256(0x01 ‖ left ‖ right)
 * The prefixes stop a leaf from being passed off as an inner node (second-preimage attack).
 * A lone node at the end of a level is promoted unchanged; Bitcoin instead duplicates it,
 * which allowed CVE-2012-2459 (two different transaction lists with the same root).
 */

export type Hash = Uint8Array;

const LEAF_PREFIX = [0x00];
const NODE_PREFIX = [0x01];

export const leafHash = (data: Uint8Array): Hash => sha256(concatBytes(LEAF_PREFIX, data));
export const nodeHash = (left: Hash, right: Hash): Hash =>
  sha256(concatBytes(NODE_PREFIX, left, right));

export interface MerkleTree {
  /** levels[0] are the leaf hashes; the last level holds only the root. */
  readonly levels: readonly (readonly Hash[])[];
}

export interface NodeRef {
  readonly level: number;
  readonly index: number;
}

export function buildTree(leaves: readonly Uint8Array[]): MerkleTree {
  invariant(leaves.length > 0, 'a Merkle tree needs at least one leaf');
  const levels: Hash[][] = [];
  let current: Hash[] = leaves.map(leafHash);
  levels.push(current);
  while (current.length > 1) {
    const next: Hash[] = [];
    for (let i = 0; i < current.length; i += 2) {
      const left = defined(current[i], 'left node');
      const right = current[i + 1];
      next.push(right ? nodeHash(left, right) : left);
    }
    levels.push(next);
    current = next;
  }
  return { levels };
}

export function leafCount(tree: MerkleTree): number {
  return tree.levels[0]?.length ?? 0;
}

export function rootOf(tree: MerkleTree): Hash {
  return defined(tree.levels.at(-1)?.[0], 'root');
}

/** The nodes from a leaf up to the root (inclusive). */
export function pathToRoot(tree: MerkleTree, leafIndex: number): NodeRef[] {
  checkIndex(tree, leafIndex);
  return tree.levels.map((_, level) => ({ level, index: leafIndex >> level }));
}

export interface ProofStep {
  readonly sibling: Hash;
  /** Which side the sibling sits on when hashing. */
  readonly side: 'left' | 'right';
  readonly ref: NodeRef;
}

/** Audit path: the sibling hashes needed to recompute the root from one leaf. */
export function inclusionProof(tree: MerkleTree, leafIndex: number): ProofStep[] {
  checkIndex(tree, leafIndex);
  const steps: ProofStep[] = [];
  for (let level = 0; level < tree.levels.length - 1; level++) {
    const nodes = defined(tree.levels[level], 'level');
    const index = leafIndex >> level;
    const siblingIndex = index ^ 1;
    const sibling = nodes[siblingIndex];
    if (!sibling) continue; // promoted lone node: nothing to hash at this level
    steps.push({
      sibling,
      side: siblingIndex < index ? 'left' : 'right',
      ref: { level, index: siblingIndex },
    });
  }
  return steps;
}

export interface VerificationTrace {
  readonly valid: boolean;
  /** Hash after each step, starting with the leaf hash. */
  readonly computed: readonly Hash[];
}

export function verifyInclusion(
  data: Uint8Array,
  proof: readonly ProofStep[],
  root: Hash,
): VerificationTrace {
  const computed: Hash[] = [leafHash(data)];
  let acc = defined(computed[0], 'leaf hash');
  for (const step of proof) {
    acc = step.side === 'left' ? nodeHash(step.sibling, acc) : nodeHash(acc, step.sibling);
    computed.push(acc);
  }
  return { valid: bytesEqual(acc, root), computed };
}

/** Nodes whose hash differs between two trees with the same number of leaves. */
export function changedNodes(a: MerkleTree, b: MerkleTree): NodeRef[] {
  invariant(leafCount(a) === leafCount(b), 'trees must have the same number of leaves');
  const out: NodeRef[] = [];
  a.levels.forEach((nodes, level) =>
    nodes.forEach((hash, index) => {
      if (!bytesEqual(hash, defined(b.levels[level]?.[index], 'node'))) out.push({ level, index });
    }),
  );
  return out;
}

function checkIndex(tree: MerkleTree, leafIndex: number) {
  invariant(
    Number.isInteger(leafIndex) && leafIndex >= 0 && leafIndex < leafCount(tree),
    'leaf index out of range',
  );
}
