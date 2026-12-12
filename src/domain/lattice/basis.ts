import { invariant } from '../shared/DomainError';

/**
 * Three-dimensional integer lattices. A lattice is every integer combination
 * c₁b₁ + c₂b₂ + c₃b₃ of its basis rows; many bases describe the same lattice
 * (they differ by a unimodular matrix), but some are far easier to work with.
 */
export type Vec3 = readonly [number, number, number];
export type Basis3 = readonly [Vec3, Vec3, Vec3];
type Row = [number, number, number];

export const vecDot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const vecNorm = (a: Vec3) => Math.sqrt(vecDot(a, a));
export const vecAdd = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const vecSub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const vecScale = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];

export function determinant([a, b, c]: Basis3): number {
  return (
    a[0] * (b[1] * c[2] - b[2] * c[1]) -
    a[1] * (b[0] * c[2] - b[2] * c[0]) +
    a[2] * (b[0] * c[1] - b[1] * c[0])
  );
}

const isIntegral = (b: Basis3) => b.every((row) => row.every(Number.isInteger));

export function isUnimodular(u: Basis3): boolean {
  return isIntegral(u) && Math.abs(determinant(u)) === 1;
}

/** Rows of U·B: each new basis vector is an integer combination of the old ones. */
export function transformBasis(u: Basis3, b: Basis3): Basis3 {
  invariant(isUnimodular(u), 'U unimodulýar bolmaly (bitin, det = ±1)');
  const row = (r: Vec3): Vec3 =>
    vecAdd(vecAdd(vecScale(b[0], r[0]), vecScale(b[1], r[1])), vecScale(b[2], r[2]));
  return [row(u[0]), row(u[1]), row(u[2])];
}

export function latticePoint(b: Basis3, c: Vec3): Vec3 {
  return vecAdd(vecAdd(vecScale(b[0], c[0]), vecScale(b[1], c[1])), vecScale(b[2], c[2]));
}

/** Coordinates of a point in the basis: solves p = c·B. */
export function coordinates(b: Basis3, p: Vec3): Vec3 {
  const det = determinant(b);
  invariant(det !== 0, 'bazis çyzykly garaşsyz bolmaly (det ≠ 0)');
  // Cramer's rule on the transposed system Bᵀ·c = p.
  const t: Basis3 = [
    [b[0][0], b[1][0], b[2][0]],
    [b[0][1], b[1][1], b[2][1]],
    [b[0][2], b[1][2], b[2][2]],
  ];
  const col = (i: number): Basis3 =>
    t.map((row, r) => row.map((v, k) => (k === i ? (p[r] ?? 0) : v))) as unknown as Basis3;
  return [determinant(col(0)) / det, determinant(col(1)) / det, determinant(col(2)) / det];
}

/**
 * Hadamard ratio (|det| / ∏‖bᵢ‖)^(1/3) ∈ (0, 1]: 1 for an orthogonal basis,
 * near 0 for long, almost parallel vectors.
 */
export function hadamardRatio(b: Basis3): number {
  const det = Math.abs(determinant(b));
  invariant(det !== 0, 'bazis çyzykly garaşsyz bolmaly (det ≠ 0)');
  return (det / (vecNorm(b[0]) * vecNorm(b[1]) * vecNorm(b[2]))) ** (1 / 3);
}

/** LLL reduction (Lenstra–Lenstra–Lovász, δ = 3/4) using integer row operations only. */
export function lll(input: Basis3, delta = 0.75): Basis3 {
  invariant(determinant(input) !== 0, 'bazis çyzykly garaşsyz bolmaly (det ≠ 0)');
  const b: Row[] = input.map((r) => [...r] as Row);
  const gramSchmidt = () => {
    const star: Vec3[] = [];
    const mu = [
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
    ];
    for (let i = 0; i < 3; i++) {
      let v: Vec3 = b[i] as Row;
      for (let j = 0; j < i; j++) {
        const sj = star[j] as Vec3;
        const m = vecDot(b[i] as Row, sj) / vecDot(sj, sj);
        (mu[i] as number[])[j] = m;
        v = vecSub(v, vecScale(sj, m));
      }
      star.push(v);
    }
    return { star, mu };
  };
  let k = 1;
  for (let guard = 0; k < 3 && guard < 10_000; guard++) {
    for (let j = k - 1; j >= 0; j--) {
      const q = Math.round((gramSchmidt().mu[k] as number[])[j] ?? 0);
      if (q !== 0) b[k] = vecSub(b[k] as Row, vecScale(b[j] as Row, q)) as Row;
    }
    const { star, mu } = gramSchmidt();
    const sk = star[k] as Vec3;
    const sk1 = star[k - 1] as Vec3;
    const m = (mu[k] as number[])[k - 1] ?? 0;
    if (vecDot(sk, sk) >= (delta - m * m) * vecDot(sk1, sk1)) {
      k++;
    } else {
      [b[k], b[k - 1]] = [b[k - 1] as Row, b[k] as Row];
      k = Math.max(k - 1, 1);
    }
  }
  return [b[0] as Row, b[1] as Row, b[2] as Row];
}

export interface CvpAnswer {
  readonly coeffs: Vec3;
  readonly point: Vec3;
  readonly distance: number;
}

const answer = (b: Basis3, coeffs: Vec3, target: Vec3): CvpAnswer => {
  const point = latticePoint(b, coeffs);
  return { coeffs, point, distance: vecNorm(vecSub(point, target)) };
};

/**
 * Babai's rounding: write the target in basis coordinates and round each one.
 * With a short, nearly orthogonal basis this finds the closest lattice point;
 * with a bad basis of the same lattice it usually lands far away.
 */
export function babaiRound(b: Basis3, target: Vec3): CvpAnswer {
  const c = coordinates(b, target);
  return answer(b, [Math.round(c[0]), Math.round(c[1]), Math.round(c[2])], target);
}

/** Exact closest vector: LLL, then search a neighbourhood of Babai's answer. */
export function closestVector(b: Basis3, target: Vec3): CvpAnswer {
  const reduced = lll(b);
  const start = babaiRound(reduced, target).coeffs;
  let best = answer(reduced, start, target);
  for (let i = -2; i <= 2; i++)
    for (let j = -2; j <= 2; j++)
      for (let k = -2; k <= 2; k++) {
        const cand = answer(reduced, [start[0] + i, start[1] + j, start[2] + k], target);
        if (cand.distance < best.distance - 1e-9) best = cand;
      }
  return { ...best, coeffs: coordinates(b, best.point).map(Math.round) as unknown as Vec3 };
}

/** Every lattice point with all coordinates in [−half, half]. */
export function pointsInBox(b: Basis3, half: number): Vec3[] {
  invariant(half > 0 && half <= 20, 'gutynyň ölçegi (0, 20] aralygynda bolmaly');
  const reduced = lll(b);
  // |cᵢ| ≤ half · Σⱼ |(B⁻¹)ⱼᵢ| bounds the coefficients of points inside the box.
  const inv = [
    coordinates(reduced, [1, 0, 0]),
    coordinates(reduced, [0, 1, 0]),
    coordinates(reduced, [0, 0, 1]),
  ];
  const bound = (i: number) =>
    Math.ceil(half * inv.reduce((s, row) => s + Math.abs(row[i] ?? 0), 0));
  const points: Vec3[] = [];
  for (let i = -bound(0); i <= bound(0); i++)
    for (let j = -bound(1); j <= bound(1); j++)
      for (let k = -bound(2); k <= bound(2); k++) {
        const p = latticePoint(reduced, [i, j, k]);
        if (p.every((x) => Math.abs(x) <= half + 1e-9)) points.push(p);
      }
  return points;
}
