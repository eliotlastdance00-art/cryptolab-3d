import { invariant } from '../shared/DomainError';
import { mod as bigMod, modInverse } from '../modular';

/**
 * Learning With Errors (Regev, 2005), toy size.
 *
 *   secret  s ∈ ℤqⁿ
 *   public  A (m×n uniform), b = A·s + e  (mod q),  eᵢ small noise
 *   encrypt bit μ: pick a subset S of rows,
 *           u = Σ aᵢ,  v = Σ bᵢ + μ·⌊q/2⌋
 *   decrypt d = v − ⟨u, s⟩ = Σ eᵢ + μ·⌊q/2⌋  →  near 0 ⇒ 0, near q/2 ⇒ 1
 *
 * Without e, s falls to Gaussian elimination; with e, recovering s is the LWE
 * problem, believed hard even for quantum computers (it reduces from lattice
 * problems). ML-KEM / Kyber (FIPS 203) is built on its module variant.
 */
export interface LweParams {
  readonly n: number;
  readonly m: number;
  readonly q: number;
  /** Each error term is uniform in [−noise, noise]. */
  readonly noise: number;
}

export interface LweKeys {
  readonly secret: readonly number[];
  readonly a: readonly (readonly number[])[];
  readonly b: readonly number[];
  readonly errors: readonly number[];
}

export interface LweCiphertext {
  readonly subset: readonly number[];
  readonly u: readonly number[];
  readonly v: number;
}

export interface LweDecryption {
  /** v − ⟨u, s⟩ mod q */
  readonly d: number;
  readonly bit: 0 | 1;
  /** Accumulated noise: the signed distance from the ideal value 0 or ⌊q/2⌋. */
  readonly noise: number;
}

export const modQ = (a: number, q: number) => ((a % q) + q) % q;
/** Representative in (−q/2, q/2]. */
export const centeredMod = (a: number, q: number) => {
  const r = modQ(a, q);
  return r > q / 2 ? r - q : r;
};

export function checkParams(p: LweParams): void {
  invariant(Number.isInteger(p.q) && p.q >= 5, 'q ≥ 5 bitin san bolmaly');
  invariant(Number.isInteger(p.n) && p.n >= 1, 'n ≥ 1 bolmaly');
  invariant(Number.isInteger(p.m) && p.m >= p.n, 'm ≥ n bolmaly');
  invariant(
    Number.isInteger(p.noise) && p.noise >= 0 && p.noise < p.q / 2,
    'ses 0 ≤ B < q/2 bolmaly',
  );
}

const uniform = (random: () => number, k: number) => Math.floor(random() * k);

export function lweKeyGen(p: LweParams, random: () => number): LweKeys {
  checkParams(p);
  const secret = Array.from({ length: p.n }, () => uniform(random, p.q));
  const a = Array.from({ length: p.m }, () =>
    Array.from({ length: p.n }, () => uniform(random, p.q)),
  );
  const errors = Array.from({ length: p.m }, () => uniform(random, 2 * p.noise + 1) - p.noise);
  const b = a.map((row, i) =>
    modQ(row.reduce((s, x, j) => s + x * (secret[j] ?? 0), 0) + (errors[i] ?? 0), p.q),
  );
  return { secret, a, b, errors };
}

export function lweEncrypt(
  p: LweParams,
  keys: Pick<LweKeys, 'a' | 'b'>,
  bit: 0 | 1,
  subset: readonly number[],
): LweCiphertext {
  invariant(subset.length > 0, 'bölek köplük boş bolmaly däl');
  invariant(
    subset.every((i) => Number.isInteger(i) && i >= 0 && i < p.m) &&
      new Set(subset).size === subset.length,
    'bölek köplük dürli setir belgilerinden durmaly',
  );
  const u = Array.from({ length: p.n }, (_, j) =>
    modQ(
      subset.reduce((s, i) => s + (keys.a[i]?.[j] ?? 0), 0),
      p.q,
    ),
  );
  const v = modQ(subset.reduce((s, i) => s + (keys.b[i] ?? 0), 0) + bit * Math.floor(p.q / 2), p.q);
  return { subset, u, v };
}

export function lweDecrypt(
  p: LweParams,
  secret: readonly number[],
  ct: LweCiphertext,
): LweDecryption {
  const d = modQ(ct.v - ct.u.reduce((s, x, j) => s + x * (secret[j] ?? 0), 0), p.q);
  const half = Math.floor(p.q / 2);
  const bit = Math.abs(centeredMod(d - half, p.q)) < Math.abs(centeredMod(d, p.q)) ? 1 : 0;
  return { d, bit, noise: centeredMod(d - bit * half, p.q) };
}

/** Random subset of the m rows: each row joins with probability ½ (never empty). */
export function randomSubset(m: number, random: () => number): number[] {
  const subset = Array.from({ length: m }, (_, i) => i).filter(() => random() < 0.5);
  return subset.length > 0 ? subset : [uniform(random, m)];
}

/**
 * The noiseless attack: Gaussian elimination mod a prime q on A·s = b.
 * Returns undefined when the rows do not determine s.
 */
export function solveLinearMod(
  a: readonly (readonly number[])[],
  b: readonly number[],
  q: number,
): number[] | undefined {
  const n = a[0]?.length ?? 0;
  const rows = a.map((row, i) => [...row, b[i] ?? 0].map((x) => modQ(x, q)));
  let r = 0;
  for (let col = 0; col < n; col++) {
    const pivot = rows.findIndex((row, i) => i >= r && (row[col] ?? 0) !== 0);
    if (pivot < 0) return undefined;
    [rows[r], rows[pivot]] = [rows[pivot] as number[], rows[r] as number[]];
    const pr = rows[r] as number[];
    const inv = modInverse(BigInt(pr[col] ?? 0), BigInt(q));
    invariant(inv !== undefined, 'q ýönekeý san bolmaly');
    const k = Number(bigMod(inv, BigInt(q)));
    for (let j = 0; j <= n; j++) pr[j] = modQ((pr[j] ?? 0) * k, q);
    rows.forEach((row, i) => {
      if (i === r) return;
      const f = row[col] ?? 0;
      if (f !== 0) for (let j = 0; j <= n; j++) row[j] = modQ((row[j] ?? 0) - f * (pr[j] ?? 0), q);
    });
    r++;
  }
  return rows.slice(0, n).map((row) => row[n] ?? 0);
}
