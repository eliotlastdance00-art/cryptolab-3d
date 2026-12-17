import { invariant } from '../shared/DomainError';

/** Who is connected to whom: `graph[i]` lists the peers of node i (both directions). */
export type Graph = readonly (readonly number[])[];
export type Point3 = readonly [number, number, number];

const dist2 = (a: Point3, b: Point3) =>
  (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;

/** Links every point to its `k` nearest others; links go both ways. Deterministic. */
export function nearestGraph(points: readonly Point3[], k: number): Graph {
  invariant(Number.isInteger(k) && k > 0 && k < points.length, `k 1…${points.length - 1}: ${k}`);
  const peers = points.map(() => new Set<number>());
  points.forEach((p, i) => {
    points
      .map((q, j) => ({ j, d: dist2(p, q) }))
      .filter(({ j }) => j !== i)
      .sort((a, b) => a.d - b.d || a.j - b.j)
      .slice(0, k)
      .forEach(({ j }) => (peers[i]?.add(j), peers[j]?.add(i)));
  });
  return peers.map((s) => [...s].sort((a, b) => a - b));
}

/** `n` points spread evenly on the unit sphere (Fibonacci lattice). */
export function fibonacciSphere(n: number): Point3[] {
  invariant(Number.isInteger(n) && n > 0, `nokat sany položitel bitin san: ${n}`);
  const golden = Math.PI * (3 - Math.sqrt(5));
  return Array.from({ length: n }, (_, i) => {
    const y = n === 1 ? 0 : 1 - (2 * i) / (n - 1);
    const r = Math.sqrt(1 - y * y);
    return [Math.cos(golden * i) * r, y, Math.sin(golden * i) * r] as const;
  });
}

export interface Delivery {
  readonly node: number;
  /** Who passed the block on. */
  readonly from: number;
  /** Links travelled from the source. */
  readonly hop: number;
  /** The node's own verdict, from checking the block itself. */
  readonly accepted: boolean;
}

/**
 * How a new block spreads with no server: the source hands it to its peers;
 * each online node checks it on its own, and only passes on a block it accepts.
 * An invalid block is therefore stopped by the first nodes that see it.
 *
 * Each node gets the block once, by the shortest path (breadth first). Offline
 * nodes neither receive nor relay. Returned in delivery order.
 */
export function relay(
  graph: Graph,
  source: number,
  online: (node: number) => boolean,
  valid: boolean,
): Delivery[] {
  invariant(graph[source] !== undefined, `node ${source} ýok`);
  const seen = new Set([source]);
  const out: Delivery[] = [];
  let frontier = [source];
  for (let hop = 1; frontier.length > 0; hop++) {
    const next: number[] = [];
    for (const from of frontier) {
      for (const node of graph[from] ?? []) {
        if (seen.has(node) || !online(node)) continue;
        seen.add(node);
        out.push({ node, from, hop, accepted: valid });
        if (valid) next.push(node);
      }
    }
    frontier = next;
  }
  return out;
}
