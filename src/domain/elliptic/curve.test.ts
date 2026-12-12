import { DomainError } from '../shared/DomainError';
import {
  add,
  addTrace,
  enumeratePoints,
  INFINITY,
  isOnCurve,
  makeCurve,
  negate,
  pointOrder,
  pointsEqual,
  scalarMultiply,
  scalarMultiplyTrace,
  type Point,
} from './curve';
import { SECP256K1 } from './presets';

// Textbook curve (Paar & Pelzl): y² = x³ + 2x + 2 over 𝔽₁₇, 19 points incl. 𝒪.
const c17 = makeCurve(2n, 2n, 17n);
const P: Point = { x: 5n, y: 1n };

describe('curve basics', () => {
  it('rejects singular curves and tiny fields', () => {
    expect(() => makeCurve(0n, 0n, 17n)).toThrow(DomainError);
    expect(() => makeCurve(1n, 1n, 3n)).toThrow(DomainError);
  });

  it('checks membership', () => {
    expect(isOnCurve(c17, P)).toBe(true);
    expect(isOnCurve(c17, { x: 5n, y: 2n })).toBe(false);
    expect(isOnCurve(c17, INFINITY)).toBe(true);
  });

  it('enumerates all 18 affine points of the textbook curve', () => {
    const pts = enumeratePoints(c17);
    expect(pts).toHaveLength(18);
    expect(pts.every((q) => isOnCurve(c17, q))).toBe(true);
  });

  it('refuses to enumerate huge fields', () => {
    expect(() => enumeratePoints(SECP256K1.curve)).toThrow(DomainError);
  });
});

describe('group law', () => {
  it('matches the textbook: 2·(5,1) = (6,3), 3·(5,1) = (10,6)', () => {
    expect(add(c17, P, P)).toEqual({ x: 6n, y: 3n });
    expect(add(c17, { x: 6n, y: 3n }, P)).toEqual({ x: 10n, y: 6n });
  });

  it('has identity, inverses, commutativity and associativity on every point', () => {
    const pts: Point[] = [...enumeratePoints(c17), INFINITY];
    for (const A of pts) {
      expect(pointsEqual(add(c17, A, INFINITY), A)).toBe(true);
      expect(add(c17, A, negate(c17, A))).toBe(INFINITY);
      for (const B of pts) {
        const AB = add(c17, A, B);
        expect(isOnCurve(c17, AB)).toBe(true);
        expect(pointsEqual(AB, add(c17, B, A))).toBe(true);
      }
    }
    for (const A of pts.slice(0, 6))
      for (const B of pts.slice(6, 12))
        for (const C of pts.slice(12)) {
          expect(pointsEqual(add(c17, add(c17, A, B), C), add(c17, A, add(c17, B, C)))).toBe(true);
        }
  });

  it('reports the kind of addition and the slope', () => {
    expect(addTrace(c17, P, P)).toMatchObject({ kind: 'tangent', lambda: 13n });
    expect(addTrace(c17, P, { x: 6n, y: 3n }).kind).toBe('chord');
    expect(addTrace(c17, P, negate(c17, P))).toEqual({ result: INFINITY, kind: 'inverse' });
    expect(addTrace(c17, INFINITY, P)).toEqual({ result: P, kind: 'identity' });
  });

  it('doubling a point with y = 0 gives 𝒪', () => {
    const c = makeCurve(0n, 7n, 97n);
    const two = enumeratePoints(c).find((q) => q.y === 0n);
    if (two) expect(add(c, two, two)).toBe(INFINITY);
  });
});

describe('scalar multiplication', () => {
  it('equals repeated addition', () => {
    let Q: Point = INFINITY;
    for (let k = 0n; k <= 25n; k++) {
      expect(pointsEqual(scalarMultiply(c17, k, P), Q)).toBe(true);
      Q = add(c17, Q, P);
    }
  });

  it('every point of the prime-order textbook group has order 19', () => {
    for (const q of enumeratePoints(c17)) expect(pointOrder(c17, q)).toBe(19n);
  });

  it('records one double (and maybe add) per bit', () => {
    const { steps } = scalarMultiplyTrace(c17, 13n, P); // 1101
    expect(steps.map((s) => s.bit)).toEqual([1, 1, 0, 1]);
    expect(pointsEqual(steps[2]!.afterDouble, steps[2]!.afterAdd)).toBe(true);
    expect(() => scalarMultiply(c17, -1n, P)).toThrow(DomainError);
  });

  it('works on secp256k1: 2G is the published value and n·G = 𝒪', () => {
    const { curve, G, n } = SECP256K1;
    expect(isOnCurve(curve, G)).toBe(true);
    expect(add(curve, G, G)).toEqual({
      x: 0xc6047f9441ed7d6d3045406e95c07cd85c778e4b8cef3ca7abac09b95c709ee5n,
      y: 0x1ae168fea63dc339a3c58419466ceaeef7f632653266d0e1236431a950cfe52an,
    });
    expect(scalarMultiply(curve, n, G)).toBe(INFINITY);
  });
});
