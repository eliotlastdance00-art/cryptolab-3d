import {
  BAD_BASIS,
  BOX_HALF,
  GOOD_BASIS,
  latticePoints,
  linearAttack,
  lweSetup,
  noiseExperiment,
  randomTarget,
  reduceBasis,
  scrambleBasis,
  sendBit,
  solveCvp,
  viewBasis,
} from './exploreLattice';

const setupOf = (noise: number, seed = 1) => {
  const r = lweSetup(noise, seed);
  if (!r.ok) throw new Error(r.error);
  return r.value;
};

describe('lattice use cases', () => {
  it('good and bad bases share the volume but not the shape', () => {
    const good = viewBasis(GOOD_BASIS);
    const bad = viewBasis(BAD_BASIS);
    expect(bad.determinant).toBe(good.determinant);
    expect(good.hadamard).toBeGreaterThan(bad.hadamard * 3);
    expect(Math.max(...bad.lengths)).toBeGreaterThan(Math.max(...good.lengths) * 3);
  });

  it('scrambling keeps the lattice and LLL repairs it', () => {
    const scrambled = scrambleBasis(GOOD_BASIS, 9, 6);
    expect(viewBasis(scrambled).determinant).toBe(30);
    expect(scrambled.every((r) => r.every((x) => Math.abs(x) <= 60))).toBe(true);
    expect(scrambleBasis(GOOD_BASIS, 9, 6)).toEqual(scrambled);
    expect(viewBasis(reduceBasis(BAD_BASIS)).hadamard).toBeGreaterThan(0.9);
    const key = (b: typeof GOOD_BASIS) =>
      latticePoints(b)
        .map((p) => p.join())
        .sort();
    expect(key(scrambled)).toEqual(key(GOOD_BASIS));
  });

  it('caps runaway entries when scrambling many times', () => {
    const b = scrambleBasis(BAD_BASIS, 3, 60);
    expect(b.every((r) => r.every((x) => Math.abs(x) <= 60))).toBe(true);
  });

  it('targets stay inside the box and CVP reports Babai correctness', () => {
    const t = randomTarget(4);
    expect(t.every((x) => Math.abs(x) <= 4)).toBe(true);
    expect(randomTarget(4)).toEqual(t);
    const good = solveCvp(GOOD_BASIS, [0.2, -0.3, 0.1]);
    expect(good.correct).toBe(true);
    expect(good.babai.point).toEqual([0, 0, 0]);
    let badFails = 0;
    for (let s = 0; s < 40; s++) if (!solveCvp(BAD_BASIS, randomTarget(s)).correct) badFails++;
    expect(badFails).toBeGreaterThan(15);
    expect(BOX_HALF).toBe(6);
  });
});

describe('LWE use cases', () => {
  it('validates noise', () => {
    expect(lweSetup(-1, 0).ok).toBe(false);
    expect(lweSetup(25, 0).ok).toBe(false);
    expect(lweSetup(1.5, 0).ok).toBe(false);
  });

  it('sends bits correctly with small noise', () => {
    const s = setupOf(2);
    for (let seed = 0; seed < 50; seed++) {
      const msg = sendBit(s, (seed % 2) as 0 | 1, seed);
      expect(msg.correct).toBe(true);
      expect(msg.decryption.bit).toBe(msg.bit);
    }
    expect(noiseExperiment(s, 1)).toEqual({ trials: 100, errors: 0 });
  });

  it('large noise produces decryption errors', () => {
    expect(noiseExperiment(setupOf(20), 1).errors).toBeGreaterThan(5);
  });

  it('the linear attack works only without noise', () => {
    expect(linearAttack(setupOf(0)).success).toBe(true);
    const noisy = linearAttack(setupOf(3));
    expect(noisy.success).toBe(false);
  });
});
