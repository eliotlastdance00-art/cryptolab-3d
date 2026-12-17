import { chordRegions, MAX_DRAWN_POINTS, spreadPoints } from '@domain/counting';
import {
  collatzPath,
  eulerPolynomial,
  integerSqrt,
  isPrime,
  isSquare,
  smallestFactor,
  sumOfOdds,
} from '@domain/numbers';
import type { IntegerClaim } from '../../claims/Claim';
import { message, type Message } from '../../shared/Message';
import type { Source } from '../../shared/Source';

/** What to draw for one case. Plain data: the presentation layer only scales it. */
export type Picture =
  | { readonly kind: 'circle'; readonly points: readonly (readonly [number, number])[] }
  /** A number as a rectangle of dots: a prime only fits in a single row. */
  | { readonly kind: 'rectangle'; readonly rows: bigint; readonly columns: bigint }
  /** A number between two neighbouring squares; `at` runs from 0 to 1. */
  | { readonly kind: 'between'; readonly root: bigint; readonly at: number }
  /** A square grown by one L-shaped layer per odd number. */
  | { readonly kind: 'layers'; readonly count: number }
  /** A walk; heights are on a logarithmic scale from 0 to 1. */
  | { readonly kind: 'walk'; readonly heights: readonly number[] };

/** One case, checked: what happened there, in words and as a picture. */
export interface CaseView {
  readonly text: Message;
  readonly picture: Picture;
}

export interface HunterClaim extends IntegerClaim {
  /** Why it is true, false or open; shown at the end. */
  readonly why: Message;
  readonly source: Source;
  readonly look: (n: bigint) => CaseView;
}

/** 991n² + 1 is a square here for the first time (the fundamental solution of x² − 991y² = 1). */
export const PELL_COUNTEREXAMPLE = 12055735790331359447442538767n;
const pell = (n: bigint) => 991n * n * n + 1n;

const OEIS = (id: string, name: string): Source => ({
  label: `OEIS ${id} · ${name}`,
  url: `https://oeis.org/${id}`,
});

/** How a claim ends: its status, reason and source always agree. */
const refuted = (counterexample: bigint, why: Message, source: Source) =>
  ({ status: { kind: 'refuted', counterexample }, why, source }) as const;
const proved = (why: Message, source: Source) =>
  ({ status: { kind: 'proved', proof: why, source }, why, source }) as const;
const open = (why: Message, source: Source) =>
  ({ status: { kind: 'conjecture', source }, why, source }) as const;

/**
 * Five claims in this order: a pattern breaks early, then late, then further
 * than any computer can count; then one that never breaks, with its proof; then
 * one nobody has settled. The order follows Stylianides (nrich.maths.org/6664).
 */
export const HUNTER_CLAIMS: readonly HunterClaim[] = [
  {
    id: 'circle',
    statement: message('hunter.circle.statement'),
    from: 1n,
    maxCases: MAX_DRAWN_POINTS,
    maxCase: BigInt(MAX_DRAWN_POINTS),
    holds: (n) => BigInt(chordRegions(Number(n))) === 2n ** (n - 1n),
    look: (n) => ({
      text: message('hunter.circle.case', {
        n,
        regions: chordRegions(Number(n)),
        expected: 2n ** (n - 1n),
      }),
      picture: { kind: 'circle', points: spreadPoints(Number(n)) },
    }),
    ...refuted(6n, message('hunter.circle.why'), OEIS('A000127', 'regions of a circle')),
  },
  {
    id: 'euler',
    statement: message('hunter.euler.statement'),
    from: 0n,
    maxCases: 1000,
    maxCase: 100_000n,
    holds: (n) => isPrime(eulerPolynomial(n)),
    look: (n) => {
      const value = eulerPolynomial(n);
      const rows = smallestFactor(value);
      const prime = rows === value;
      return {
        text: prime
          ? message('hunter.euler.prime', { n, value })
          : message('hunter.euler.composite', { n, value, rows, columns: value / rows }),
        picture: {
          kind: 'rectangle',
          rows: prime ? 1n : rows,
          columns: prime ? value : value / rows,
        },
      };
    },
    ...refuted(40n, message('hunter.euler.why'), OEIS('A005846', 'n² + n + 41')),
  },
  {
    id: 'pell',
    statement: message('hunter.pell.statement'),
    from: 1n,
    maxCases: 10_000,
    maxCase: 10n ** 30n,
    holds: (n) => !isSquare(pell(n)),
    look: (n) => {
      const value = pell(n);
      const root = integerSqrt(value);
      const gap = 2n * root + 1n;
      return {
        text: isSquare(value)
          ? message('hunter.pell.square', { root })
          : message('hunter.pell.between', { value, root, next: root + 1n }),
        picture: {
          kind: 'between',
          root,
          at: Number(((value - root * root) * 10_000n) / gap) / 10_000,
        },
      };
    },
    ...refuted(PELL_COUNTEREXAMPLE, message('hunter.pell.why'), OEIS('A154651', '991·k² + 1')),
  },
  {
    id: 'odds',
    statement: message('hunter.odds.statement'),
    from: 1n,
    maxCases: 1000,
    maxCase: 100n,
    holds: (n) => sumOfOdds(n) === n * n,
    look: (n) => ({
      text: message('hunter.odds.case', { n, sum: sumOfOdds(n), last: 2n * n - 1n }),
      picture: { kind: 'layers', count: Number(n) },
    }),
    ...proved(message('hunter.odds.why'), OEIS('A000290', 'squares')),
  },
  {
    id: 'collatz',
    statement: message('hunter.collatz.statement'),
    from: 1n,
    maxCases: 10_000,
    maxCase: 1_000_000_000_000n,
    holds: (n) => collatzPath(n).at(-1) === 1n,
    look: (n) => {
      const path = collatzPath(n);
      const peak = path.reduce((a, b) => (a > b ? a : b));
      const top = Math.log2(Number(peak)) || 1;
      return {
        text: message('hunter.collatz.case', { n, steps: path.length - 1, peak }),
        picture: { kind: 'walk', heights: path.map((x) => Math.log2(Number(x)) / top) },
      };
    },
    ...open(message('hunter.collatz.why'), {
      label: 'D. Barina · The Journal of Supercomputing 81:810 (2025)',
      url: 'https://doi.org/10.1007/s11227-025-07337-0',
    }),
  },
];
