import { fibonacciSphere, nearestGraph, relay, type Graph } from './relay';

/** 0 — 1 — 2 — 3, plus 0 — 4 — 3: two routes from 0 to 3. */
const RING: Graph = [
  [1, 4],
  [0, 2],
  [1, 3],
  [2, 4],
  [0, 3],
];
const all = () => true;

describe('relay', () => {
  it('spreads a valid block to every online node, nearest first', () => {
    const out = relay(RING, 0, all, true);
    expect(out.map((d) => [d.node, d.hop])).toEqual([
      [1, 1],
      [4, 1],
      [2, 2],
      [3, 2],
    ]);
    expect(out.every((d) => d.accepted)).toBe(true);
  });

  it('stops an invalid block at the first peers: they check it and do not pass it on', () => {
    const out = relay(RING, 0, all, false);
    expect(out.map((d) => d.node)).toEqual([1, 4]);
    expect(out.every((d) => !d.accepted)).toBe(true);
  });

  it('routes around offline nodes, and leaves cut-off nodes behind', () => {
    expect(relay(RING, 0, (n) => n !== 1, true).map((d) => d.node)).toEqual([4, 3, 2]);
    const cut = relay(RING, 0, (n) => n !== 1 && n !== 4, true);
    expect(cut).toEqual([]);
  });

  it('refuses an unknown source', () => {
    expect(() => relay(RING, 9, all, true)).toThrow();
  });
});

describe('nearestGraph and fibonacciSphere', () => {
  const points = fibonacciSphere(16);

  it('places points on the unit sphere', () => {
    expect(points).toHaveLength(16);
    points.forEach((p) => expect(Math.hypot(...p)).toBeCloseTo(1, 9));
    expect(fibonacciSphere(1)).toEqual([[1, 0, 0]]);
  });

  it('links each point to at least k peers, both ways, and is connected', () => {
    const graph = nearestGraph(points, 3);
    graph.forEach((peers, i) => {
      expect(peers.length).toBeGreaterThanOrEqual(3);
      peers.forEach((j) => expect(graph[j]).toContain(i));
    });
    expect(relay(graph, 0, all, true)).toHaveLength(15);
  });

  it('validates its inputs', () => {
    expect(() => nearestGraph(points, 0)).toThrow();
    expect(() => nearestGraph(points, 16)).toThrow();
    expect(() => fibonacciSphere(0)).toThrow();
  });
});
