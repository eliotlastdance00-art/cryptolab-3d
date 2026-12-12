import { concatBytes, toHex } from '../hashing/bits';
import { sha256 } from '../hashing/sha256';
import { DomainError } from '../shared/DomainError';
import {
  buildTree,
  changedNodes,
  inclusionProof,
  leafHash,
  nodeHash,
  pathToRoot,
  rootOf,
  verifyInclusion,
  type Hash,
} from './merkle';

const enc = (s: string) => new TextEncoder().encode(s);
const leaves = (n: number) => Array.from({ length: n }, (_, i) => enc(`tx${i}`));

/** RFC 6962 §2.1 recursive definition, used as an independent reference. */
function mth(data: Uint8Array[]): Hash {
  if (data.length === 1) return leafHash(data[0]!);
  let k = 1;
  while (k * 2 < data.length) k *= 2;
  return nodeHash(mth(data.slice(0, k)), mth(data.slice(k)));
}

describe('hashing with domain separation', () => {
  it('prefixes leaves with 0x00 and nodes with 0x01', () => {
    const a = enc('a');
    expect(toHex(leafHash(a))).toBe(toHex(sha256(concatBytes([0], a))));
    const l = leafHash(a);
    expect(toHex(nodeHash(l, l))).toBe(toHex(sha256(concatBytes([1], l, l))));
  });

  it('a leaf can never collide with an inner node built from the same bytes', () => {
    const l = leafHash(enc('x'));
    const r = leafHash(enc('y'));
    expect(toHex(leafHash(concatBytes(l, r)))).not.toBe(toHex(nodeHash(l, r)));
  });
});

describe('buildTree', () => {
  it('matches the RFC 6962 recursive definition for 1…33 leaves', () => {
    for (let n = 1; n <= 33; n++) {
      const data = leaves(n);
      expect(toHex(rootOf(buildTree(data)))).toBe(toHex(mth(data)));
    }
  });

  it('has ⌈log₂ n⌉ + 1 levels and promotes lone nodes', () => {
    const tree = buildTree(leaves(5));
    expect(tree.levels.map((l) => l.length)).toEqual([5, 3, 2, 1]);
    expect(toHex(tree.levels[1]![2]!)).toBe(toHex(tree.levels[0]![4]!));
  });

  it('a single leaf is its own root', () => {
    expect(toHex(rootOf(buildTree([enc('only')])))).toBe(toHex(leafHash(enc('only'))));
  });

  it('rejects an empty list', () => {
    expect(() => buildTree([])).toThrow(DomainError);
  });

  it('avoids CVE-2012-2459: duplicating the last leaf changes the root', () => {
    const three = leaves(3);
    const four = [...three, three[2]!];
    expect(toHex(rootOf(buildTree(three)))).not.toBe(toHex(rootOf(buildTree(four))));
  });
});

describe('inclusion proofs', () => {
  it('verify for every leaf of trees with 1…20 leaves', () => {
    for (let n = 1; n <= 20; n++) {
      const data = leaves(n);
      const tree = buildTree(data);
      data.forEach((d, i) => {
        const proof = inclusionProof(tree, i);
        expect(proof.length).toBeLessThanOrEqual(Math.ceil(Math.log2(n)));
        expect(verifyInclusion(d, proof, rootOf(tree)).valid).toBe(true);
      });
    }
  });

  it('fail for tampered data or a wrong root', () => {
    const tree = buildTree(leaves(6));
    const proof = inclusionProof(tree, 2);
    expect(verifyInclusion(enc('tx2!'), proof, rootOf(tree)).valid).toBe(false);
    expect(verifyInclusion(enc('tx2'), proof, leafHash(enc('x'))).valid).toBe(false);
  });

  it('records each recomputed hash, ending at the root', () => {
    const tree = buildTree(leaves(4));
    const trace = verifyInclusion(enc('tx1'), inclusionProof(tree, 1), rootOf(tree));
    expect(trace.computed).toHaveLength(3);
    expect(toHex(trace.computed[2]!)).toBe(toHex(rootOf(tree)));
  });

  it('puts the sibling on the correct side', () => {
    const proof = inclusionProof(buildTree(leaves(4)), 1);
    expect(proof.map((s) => s.side)).toEqual(['left', 'right']);
    expect(proof.map((s) => s.ref)).toEqual([
      { level: 0, index: 0 },
      { level: 1, index: 1 },
    ]);
  });

  it('skips levels where the node was promoted', () => {
    const proof = inclusionProof(buildTree(leaves(5)), 4);
    expect(proof).toHaveLength(1); // only the left subtree of 4 leaves at the top
  });

  it('rejects an out-of-range index', () => {
    const tree = buildTree(leaves(3));
    expect(() => inclusionProof(tree, 3)).toThrow(DomainError);
    expect(() => pathToRoot(tree, -1)).toThrow(DomainError);
  });
});

describe('pathToRoot and changedNodes', () => {
  it('walks from leaf to root', () => {
    expect(pathToRoot(buildTree(leaves(6)), 5)).toEqual([
      { level: 0, index: 5 },
      { level: 1, index: 2 },
      { level: 2, index: 1 },
      { level: 3, index: 0 },
    ]);
  });

  it('a tampered leaf changes exactly its path to the root', () => {
    const data = leaves(6);
    const edited = [...data];
    edited[3] = enc('tx3 (üýtgedilen)');
    const a = buildTree(data);
    expect(changedNodes(a, buildTree(edited))).toEqual(pathToRoot(a, 3));
  });

  it('rejects trees of different sizes', () => {
    expect(() => changedNodes(buildTree(leaves(2)), buildTree(leaves(3)))).toThrow(DomainError);
  });
});
