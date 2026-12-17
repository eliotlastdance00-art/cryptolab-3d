import { chordRegions } from '../../src/domain/counting';
import {
  inscribedRatio,
  outline,
  perimeter,
  sphereCircle,
  widest,
  type Shape,
} from '../../src/domain/geometry';
import { eulerPolynomial, isPrime, smallestFactor } from '../../src/domain/numbers';
import { loadFixture } from './fixtures';

describe('claims against OEIS and SymPy', () => {
  it('n² + n + 41: values, primality and smallest factors for n = 0…120', () => {
    const { vectors } = loadFixture<{
      n: number;
      value: number;
      prime: boolean;
      smallestFactor: number;
    }>('euler-polynomial');
    expect(vectors.find((v) => !v.prime)?.n).toBe(40);
    for (const v of vectors) {
      const value = eulerPolynomial(BigInt(v.n));
      expect(value).toBe(BigInt(v.value));
      expect(isPrime(value), `n = ${v.n}`).toBe(v.prime);
      expect(smallestFactor(value)).toBe(BigInt(v.smallestFactor));
    }
  });

  it('regions of a disc match exact geometry', () => {
    for (const v of loadFixture<{ points: number; regions: number }>('circle-regions').vectors)
      expect(chordRegions(v.points), `${v.points} points`).toBe(v.regions);
  });

  it('ratios of length to width: shapes, inscribed polygons and circles on a sphere', () => {
    type Row = { kind: Shape | 'polygon' | 'sphere'; at: number; ratio: number };
    for (const { kind, at, ratio } of loadFixture<Row>('pi-ratios').vectors) {
      const name = `${kind} ${at}`;
      if (kind === 'polygon')
        expect(inscribedRatio(Math.log2(at / 6)).ratio, name).toBeCloseTo(ratio, 12);
      else if (kind === 'sphere') expect(sphereCircle(at).ratio, name).toBeCloseTo(ratio, 12);
      else {
        // Measured with 720 pieces, so always a little short of the curve.
        const points = outline(kind, at / 100);
        expect(perimeter(points) / widest(points).length, name).toBeCloseTo(ratio, 4);
      }
    }
  });
});
