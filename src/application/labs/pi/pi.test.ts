import { checkProof } from '@domain/logic';
import { reviewProof } from '../../proofs/Proof';
import { PI_CHECKPOINTS } from './checkpoints';
import { measureShape, OTHER_SHAPES } from './measure';
import { circleOn } from './surface';
import { PI_PROOF } from './theorem';

const permutations = <T>(xs: readonly T[]): T[][] =>
  xs.length === 0
    ? [[]]
    : xs.flatMap((x, i) =>
        permutations([...xs.slice(0, i), ...xs.slice(i + 1)]).map((p) => [x, ...p]),
      );

const TRUE_LINES = PI_PROOF.filter((line) => !line.isFalse);
const BOOK_ORDER = ['enlarged', 'scaling', 'polygons', 'perimeters', 'bound', 'diameter', 'ratio'];

describe('measureShape', () => {
  it('has the size asked for, and a ratio that size does not change', () => {
    for (const size of [1, 4, 10]) {
      const m = measureShape('circle', size);
      expect(m.widest.length).toBeCloseTo(size, 10);
      expect(m.ratio).toBeCloseTo(measureShape('circle', 1).ratio, 10);
    }
  });

  it('finds π outside the circle in exactly one of the other shapes', () => {
    expect(measureShape('circle', 3).isPi).toBe(true);
    expect(OTHER_SHAPES.filter((s) => measureShape(s, 3, 95).isPi)).toEqual(['reuleaux']);
  });
});

describe('the proof that C/d is constant', () => {
  it('accepts exactly the orders in which each line follows from earlier ones', () => {
    // Checked against a second, independent reading of `needs`, in all 5,040 orders.
    const at = (order: readonly string[], id: string) => order.indexOf(id);
    let right = 0;
    for (const order of permutations(TRUE_LINES.map((l) => l.id))) {
      const follows = TRUE_LINES.every((l) => l.needs.every((n) => at(order, n) < at(order, l.id)));
      expect(checkProof(PI_PROOF, order).kind === 'complete').toBe(follows);
      if (follows) right++;
    }
    expect(right).toBeGreaterThan(1);
    expect(checkProof(PI_PROOF, BOOK_ORDER)).toEqual({ kind: 'complete' });
  });

  it('ends with the ratio, and needs every other true line for it', () => {
    const rests = (id: string): string[] => {
      const line = PI_PROOF.find((l) => l.id === id)!;
      return [id, ...line.needs.flatMap(rests)];
    };
    expect(new Set(rests('ratio'))).toEqual(new Set(TRUE_LINES.map((l) => l.id)));
  });

  it('does not show the lines in a working order, and has one false line', () => {
    expect(
      checkProof(
        PI_PROOF,
        PI_PROOF.map((l) => l.id),
      ).kind,
    ).toBe('gap');
    expect(PI_PROOF.filter((l) => l.isFalse)).toHaveLength(1);
  });

  it('says where the problem is, not what the answer is', () => {
    expect(reviewProof(PI_PROOF, BOOK_ORDER).text.key).toBe('proof.complete');
    expect(reviewProof(PI_PROOF, ['enlarged', 'bound']).text).toEqual({
      key: 'proof.gap',
      params: { line: 2 },
    });
    expect(reviewProof(PI_PROOF, ['many-sides']).text.params).toEqual({ line: 1 });
    expect(reviewProof(PI_PROOF, ['scaling']).text).toEqual({
      key: 'proof.unfinished',
      params: { left: 6 },
    });
  });
});

describe('circleOn', () => {
  it('keeps π on the plane and loses it on the sphere', () => {
    for (const reach of [1, 45, 90, 180]) {
      const flat = circleOn('plane', reach);
      expect(flat.ratio).toBe(Math.PI);
      expect(flat.circumference / (2 * flat.radius)).toBeCloseTo(Math.PI, 12);
      expect(circleOn('sphere', reach).ratio).toBeLessThan(flat.ratio);
      expect(circleOn('sphere', reach).radius).toBe(flat.radius);
    }
  });
});

describe('checkpoints', () => {
  it('computes the rope gap from two real circles, whatever their size', () => {
    const [rope, equator] = PI_CHECKPOINTS;
    for (const radius of [0.1, 6_371_000]) {
      const longer = (2 * Math.PI * radius + 1) / (2 * Math.PI);
      expect((longer - radius) * 100).toBeCloseTo(rope!.truth() as number, 5);
    }
    expect(rope!.kind === 'number' && rope!.accepts?.(16, rope!.truth() as number)).toBe(true);
    expect(equator!.truth()).toBe(2);
  });
});
