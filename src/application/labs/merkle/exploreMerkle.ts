import { toHex } from '@domain/hashing';
import {
  buildTree,
  changedNodes,
  inclusionProof,
  pathToRoot,
  rootOf,
  verifyInclusion,
  type MerkleTree,
  type NodeRef,
} from '@domain/merkle';
import { fail, ok, type Result } from '../../shared/Result';

export const MIN_TRANSACTIONS = 1;
export const MAX_TRANSACTIONS = 16;
export const MAX_TRANSACTION_LENGTH = 60;

export const DEFAULT_TRANSACTIONS: readonly string[] = [
  'Aýna → Merdan: 5 BTC',
  'Merdan → Leýli: 2 BTC',
  'Leýli → Serdar: 1 BTC',
  'Serdar → Aýna: 3 BTC',
  'Jeren → Batyr: 4 BTC',
  'Batyr → Jeren: 0.5 BTC',
];

const encoder = new TextEncoder();
const utf8 = (s: string) => encoder.encode(s);

/** Stable id for a node, usable as a React key and in sets. */
export const nodeId = ({ level, index }: NodeRef) => `${level}:${index}`;

export interface TreeNodeView {
  readonly id: string;
  readonly level: number;
  readonly index: number;
  readonly hash: string;
  readonly shortHash: string;
  /** Leaf only: the transaction text. */
  readonly label?: string;
  /** Inner node only: ids of its children (one child = promoted lone node). */
  readonly children: readonly string[];
}

export interface MerkleView {
  readonly nodes: readonly TreeNodeView[];
  readonly depth: number;
  readonly leafCount: number;
  readonly root: string;
}

function validate(transactions: readonly string[]): string | undefined {
  if (transactions.length < MIN_TRANSACTIONS || transactions.length > MAX_TRANSACTIONS)
    return `Geleşikleriň sany ${MIN_TRANSACTIONS} bilen ${MAX_TRANSACTIONS} aralygynda bolmaly.`;
  const tooLong = transactions.findIndex((t) => t.length > MAX_TRANSACTION_LENGTH);
  if (tooLong >= 0)
    return `Geleşik №${tooLong + 1} iň köp ${MAX_TRANSACTION_LENGTH} harp bolup biler.`;
  return undefined;
}

function toView(tree: MerkleTree, transactions: readonly string[]): MerkleView {
  const nodes: TreeNodeView[] = [];
  tree.levels.forEach((hashes, level) =>
    hashes.forEach((h, index) => {
      const hash = toHex(h);
      const below = tree.levels[level - 1];
      const children =
        level === 0 || !below
          ? []
          : [2 * index, 2 * index + 1]
              .filter((i) => i < below.length)
              .map((i) => nodeId({ level: level - 1, index: i }));
      nodes.push({
        id: nodeId({ level, index }),
        level,
        index,
        hash,
        shortHash: hash.slice(0, 6),
        children,
        ...(level === 0 ? { label: transactions[index] ?? '' } : {}),
      });
    }),
  );
  return {
    nodes,
    depth: tree.levels.length - 1,
    leafCount: transactions.length,
    root: toHex(rootOf(tree)),
  };
}

/** Use case: build the tree for a list of transactions. */
export function exploreMerkle(transactions: readonly string[]): Result<MerkleView> {
  const error = validate(transactions);
  if (error) return fail(error);
  return ok(toView(buildTree(transactions.map(utf8)), transactions));
}

export interface TamperView {
  readonly changed: readonly string[];
  readonly rootChanged: boolean;
  readonly originalRoot: string;
}

/** Use case: which nodes changed after editing transactions (same count)? */
export function detectTampering(
  original: readonly string[],
  edited: readonly string[],
): Result<TamperView> {
  const error = validate(original) ?? validate(edited);
  if (error) return fail(error);
  if (original.length !== edited.length)
    return fail('Deňeşdirmek üçin geleşikleriň sany deň bolmaly.');
  const a = buildTree(original.map(utf8));
  const b = buildTree(edited.map(utf8));
  const changed = changedNodes(a, b).map(nodeId);
  return ok({
    changed,
    rootChanged: changed.includes(nodeId({ level: a.levels.length - 1, index: 0 })),
    originalRoot: toHex(rootOf(a)),
  });
}

export interface ProofStepView {
  readonly siblingId: string;
  readonly siblingShort: string;
  readonly side: 'left' | 'right';
  /** Short hash after combining with this sibling. */
  readonly resultShort: string;
  readonly formula: string;
}

export interface ProofView {
  readonly leafIndex: number;
  readonly leafShort: string;
  readonly pathIds: readonly string[];
  readonly steps: readonly ProofStepView[];
  readonly validAgainstCurrent: boolean;
  /** Verifying the (possibly edited) transaction against a root published earlier. */
  readonly validAgainstPublished: boolean;
  readonly proofSize: number;
  readonly leafCount: number;
}

/** Use case: build and check an inclusion proof for one transaction. */
export function proveInclusion(
  transactions: readonly string[],
  leafIndex: number,
  publishedRoot: string,
): Result<ProofView> {
  const error = validate(transactions);
  if (error) return fail(error);
  if (!Number.isInteger(leafIndex) || leafIndex < 0 || leafIndex >= transactions.length)
    return fail('Geleşik saýlanmady.');

  const tree = buildTree(transactions.map(utf8));
  const data = utf8(transactions[leafIndex] ?? '');
  const proof = inclusionProof(tree, leafIndex);
  const trace = verifyInclusion(data, proof, rootOf(tree));
  const short = (i: number) => toHex(trace.computed[i] ?? new Uint8Array()).slice(0, 6);

  const steps = proof.map((step, i) => {
    const sib = toHex(step.sibling).slice(0, 6);
    const mine = short(i);
    const pair = step.side === 'left' ? `${sib} ‖ ${mine}` : `${mine} ‖ ${sib}`;
    return {
      siblingId: nodeId(step.ref),
      siblingShort: sib,
      side: step.side,
      resultShort: short(i + 1),
      formula: `H(01 ‖ ${pair}) = ${short(i + 1)}`,
    };
  });

  return ok({
    leafIndex,
    leafShort: short(0),
    pathIds: pathToRoot(tree, leafIndex).map(nodeId),
    steps,
    validAgainstCurrent: trace.valid,
    validAgainstPublished: toHex(trace.computed.at(-1) ?? new Uint8Array()) === publishedRoot,
    proofSize: proof.length,
    leafCount: transactions.length,
  });
}
