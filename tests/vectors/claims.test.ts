import { chordRegions } from '../../src/domain/counting';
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
});
