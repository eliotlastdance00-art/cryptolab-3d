import { createRandom } from '../shared/random';
import {
  babaiRound,
  closestVector,
  coordinates,
  determinant,
  hadamardRatio,
  isUnimodular,
  latticePoint,
  lll,
  pointsInBox,
  transformBasis,
  vecNorm,
  type Basis3,
  type Vec3,
} from './basis';
import {
  centeredMod,
  lweDecrypt,
  lweEncrypt,
  lweKeyGen,
  modQ,
  randomSubset,
  solveLinearMod,
  type LweParams,
} from './lwe';

const GOOD: Basis3 = [
  [3, 1, 0],
  [-1, 3, 0],
  [0, 0, 3],
];
const U: Basis3 = [
  [2, 3, 1],
  [3, 5, 2],
  [1, 2, 2],
];
const BAD = transformBasis(U, GOOD);

describe('lattice bases', () => {
  it('a unimodular change keeps the volume but ruins the shape', () => {
    expect(isUnimodular(U)).toBe(true);
    expect(Math.abs(determinant(BAD))).toBe(Math.abs(determinant(GOOD)));
    expect(determinant(GOOD)).toBe(30);
    expect(hadamardRatio(GOOD)).toBeGreaterThan(0.95);
    expect(hadamardRatio(BAD)).toBeLessThan(0.3);
  });

  it('rejects non-unimodular changes and singular bases', () => {
    expect(
      isUnimodular([
        [2, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ]),
    ).toBe(false);
    expect(
      isUnimodular([
        [0.5, 0, 0],
        [0, 2, 0],
        [0, 0, 1],
      ]),
    ).toBe(false);
    expect(() =>
      transformBasis(
        [
          [2, 0, 0],
          [0, 1, 0],
          [0, 0, 1],
        ],
        GOOD,
      ),
    ).toThrow();
    const flat: Basis3 = [
      [1, 0, 0],
      [0, 1, 0],
      [1, 1, 0],
    ];
    expect(() => hadamardRatio(flat)).toThrow();
    expect(() => coordinates(flat, [1, 1, 1])).toThrow();
    expect(() => lll(flat)).toThrow();
  });

  it('coordinates invert latticePoint', () => {
    const c: Vec3 = [2, -1, 3];
    const back = coordinates(BAD, latticePoint(BAD, c));
    back.forEach((v, i) => expect(v).toBeCloseTo(c[i]!, 9));
  });

  it('LLL recovers a short, nearly orthogonal basis of the same lattice', () => {
    const reduced = lll(BAD);
    expect(Math.abs(determinant(reduced))).toBe(30);
    expect(hadamardRatio(reduced)).toBeGreaterThan(0.9);
    // Every reduced vector is in the original lattice (integer coordinates).
    for (const v of reduced)
      for (const c of coordinates(BAD, v)) expect(Math.abs(c - Math.round(c))).toBeLessThan(1e-9);
    expect(Math.max(...reduced.map(vecNorm))).toBeLessThanOrEqual(
      Math.max(...GOOD.map(vecNorm)) + 1e-9,
    );
  });

  it('Babai finds the closest point with the good basis and fails with the bad one', () => {
    const random = createRandom(11);
    let goodHits = 0;
    let badHits = 0;
    const trials = 200;
    for (let i = 0; i < trials; i++) {
      const t: Vec3 = [random() * 16 - 8, random() * 16 - 8, random() * 16 - 8];
      const truth = closestVector(GOOD, t);
      if (Math.abs(babaiRound(GOOD, t).distance - truth.distance) < 1e-9) goodHits++;
      if (Math.abs(babaiRound(BAD, t).distance - truth.distance) < 1e-9) badHits++;
    }
    expect(goodHits / trials).toBeGreaterThan(0.9);
    expect(badHits / trials).toBeLessThan(0.5);
  });

  it('closestVector agrees with a wide brute-force search and is basis independent', () => {
    const random = createRandom(5);
    for (let i = 0; i < 20; i++) {
      const t: Vec3 = [random() * 10 - 5, random() * 10 - 5, random() * 10 - 5];
      let best = Infinity;
      for (let a = -6; a <= 6; a++)
        for (let b = -6; b <= 6; b++)
          for (let c = -6; c <= 6; c++) {
            const p = latticePoint(GOOD, [a, b, c]);
            best = Math.min(best, Math.hypot(p[0] - t[0], p[1] - t[1], p[2] - t[2]));
          }
      expect(closestVector(GOOD, t).distance).toBeCloseTo(best, 9);
      expect(closestVector(BAD, t).distance).toBeCloseTo(best, 9);
      expect(latticePoint(BAD, closestVector(BAD, t).coeffs)).toEqual(
        closestVector(BAD, t).point.map((x) => x + 0),
      );
    }
  });

  it('pointsInBox lists the same points for any basis of the lattice', () => {
    const sort = (ps: Vec3[]) => ps.map((p) => p.join(',')).sort();
    const good = pointsInBox(GOOD, 6);
    expect(sort(pointsInBox(BAD, 6))).toEqual(sort(good));
    expect(good.every((p) => p.every((x) => Math.abs(x) <= 6))).toBe(true);
    expect(good).toContainEqual([0, 0, 0]);
    expect(() => pointsInBox(GOOD, 0)).toThrow();
    expect(() => pointsInBox(GOOD, 21)).toThrow();
  });
});

describe('LWE / Regev', () => {
  const params: LweParams = { n: 4, m: 10, q: 97, noise: 2 };

  it('helpers reduce and centre mod q', () => {
    expect(modQ(-1, 97)).toBe(96);
    expect(centeredMod(96, 97)).toBe(-1);
    expect(centeredMod(48, 97)).toBe(48);
    expect(centeredMod(49, 97)).toBe(-48);
  });

  it('b = A·s + e with errors in [−B, B]', () => {
    const k = lweKeyGen(params, createRandom(1));
    expect(k.a).toHaveLength(10);
    expect(k.errors.every((e) => Math.abs(e) <= 2)).toBe(true);
    k.a.forEach((row, i) => {
      const exact = modQ(
        row.reduce((s, x, j) => s + x * k.secret[j]!, 0),
        97,
      );
      expect(centeredMod(k.b[i]! - exact, 97)).toBe(k.errors[i]);
    });
  });

  it('decrypts every bit correctly while total noise stays below q/4', () => {
    const random = createRandom(2);
    for (let i = 0; i < 300; i++) {
      const k = lweKeyGen(params, random);
      const bit = (i % 2) as 0 | 1;
      const ct = lweEncrypt(params, k, bit, randomSubset(params.m, random));
      const dec = lweDecrypt(params, k.secret, ct);
      expect(dec.bit).toBe(bit);
      expect(dec.noise).toBe(ct.subset.reduce((s, j) => s + k.errors[j]!, 0));
    }
  });

  it('too much noise makes decryption fail sometimes', () => {
    const loud: LweParams = { ...params, noise: 20 };
    const random = createRandom(3);
    let wrong = 0;
    for (let i = 0; i < 300; i++) {
      const k = lweKeyGen(loud, random);
      const ct = lweEncrypt(loud, k, 0, randomSubset(loud.m, random));
      if (lweDecrypt(loud, k.secret, ct).bit !== 0) wrong++;
    }
    expect(wrong).toBeGreaterThan(20);
  });

  it('Gaussian elimination recovers s without noise, but not with it', () => {
    const random = createRandom(4);
    let cleanHits = 0;
    let noisyHits = 0;
    for (let i = 0; i < 30; i++) {
      const clean = lweKeyGen({ ...params, noise: 0 }, random);
      if (solveLinearMod(clean.a, clean.b, 97)?.join() === clean.secret.join()) cleanHits++;
      const noisy = lweKeyGen(params, random);
      if (solveLinearMod(noisy.a, noisy.b, 97)?.join() === noisy.secret.join()) noisyHits++;
    }
    expect(cleanHits).toBe(30);
    expect(noisyHits).toBeLessThan(3);
  });

  it('solveLinearMod reports an underdetermined system', () => {
    expect(
      solveLinearMod(
        [
          [1, 2],
          [2, 4],
        ],
        [3, 6],
        97,
      ),
    ).toBeUndefined();
    expect(
      solveLinearMod(
        [
          [0, 1],
          [1, 0],
        ],
        [5, 7],
        97,
      ),
    ).toEqual([7, 5]);
    expect(() => solveLinearMod([[2]], [1], 4)).toThrow();
  });

  it('validates parameters and subsets', () => {
    const k = lweKeyGen(params, createRandom(1));
    expect(() => lweKeyGen({ ...params, q: 3 }, Math.random)).toThrow();
    expect(() => lweKeyGen({ ...params, n: 0 }, Math.random)).toThrow();
    expect(() => lweKeyGen({ ...params, m: 3 }, Math.random)).toThrow();
    expect(() => lweKeyGen({ ...params, noise: 49 }, Math.random)).toThrow();
    expect(() => lweEncrypt(params, k, 1, [])).toThrow();
    expect(() => lweEncrypt(params, k, 1, [1, 1])).toThrow();
    expect(() => lweEncrypt(params, k, 1, [10])).toThrow();
    expect(randomSubset(5, () => 0.9)).toHaveLength(1);
  });
});
