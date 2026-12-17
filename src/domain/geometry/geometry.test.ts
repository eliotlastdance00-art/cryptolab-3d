import { inscribedRatio, outline, perimeter, SHAPES, widest, type Shape } from './outline';
import { sphereCircle } from './sphere';

const ratioOf = (shape: Shape, squash?: number) => {
  const points = outline(shape, squash);
  return perimeter(points) / widest(points).length;
};

describe('outline', () => {
  it('measures the known ratios of perimeter to greatest width', () => {
    expect(ratioOf('circle')).toBeCloseTo(Math.PI, 4);
    expect(ratioOf('square')).toBeCloseTo(2 * Math.SQRT2, 12);
    expect(ratioOf('triangle')).toBeCloseTo(3, 12);
    expect(ratioOf('reuleaux')).toBeCloseTo(Math.PI, 4);
  });

  it('a polygon inside a curve is never longer than the curve', () => {
    expect(ratioOf('circle')).toBeLessThan(Math.PI);
    expect(ratioOf('reuleaux')).toBeLessThan(Math.PI);
  });

  it('squashing a circle lowers the ratio towards 2', () => {
    const ratios = [1, 0.8, 0.6, 0.4, 0.2, 0.01].map((s) => ratioOf('ellipse', s));
    expect(ratios[0]).toBeCloseTo(ratioOf('circle'), 12);
    for (let i = 1; i < ratios.length; i++) expect(ratios[i]).toBeLessThan(ratios[i - 1]!);
    expect(ratios.at(-1)).toBeCloseTo(2, 2);
  });

  it.each(SHAPES)('scaling leaves the ratio of a %s alone', (shape) => {
    const points = outline(shape, 0.5);
    for (const k of [0.1, 3, 1000]) {
      const scaled = points.map(([x, y]) => [k * x, k * y] as const);
      expect(perimeter(scaled) / widest(scaled).length).toBeCloseTo(ratioOf(shape, 0.5), 10);
    }
  });

  it('a Reuleaux triangle is equally wide in every direction, like a circle', () => {
    const points = outline('reuleaux');
    const widths = Array.from({ length: 180 }, (_, d) => {
      const [c, s] = [Math.cos((d * Math.PI) / 180), Math.sin((d * Math.PI) / 180)];
      const along = points.map(([x, y]) => x * c + y * s);
      return Math.max(...along) - Math.min(...along);
    });
    expect(Math.max(...widths) - Math.min(...widths)).toBeLessThan(1e-4);
  });

  it('refuses an impossible squash', () => {
    expect(() => outline('ellipse', 0)).toThrow('squash');
    expect(() => outline('ellipse', 2)).toThrow('squash');
  });
});

describe('inscribedRatio', () => {
  it('follows Archimedes from the hexagon past 3 10/71 at 96 sides', () => {
    expect(inscribedRatio(0)).toEqual({ sides: 6, ratio: 3 });
    const { sides, ratio } = inscribedRatio(4);
    expect(sides).toBe(96);
    expect(ratio).toBeGreaterThan(3 + 10 / 71);
    expect(ratio).toBeLessThan(Math.PI);
  });

  it('always grows and never reaches π', () => {
    for (let k = 1; k <= 12; k++) {
      expect(inscribedRatio(k).ratio).toBeGreaterThan(inscribedRatio(k - 1).ratio);
      expect(inscribedRatio(k).ratio).toBeLessThan(Math.PI);
    }
    expect(() => inscribedRatio(-1)).toThrow('doublings');
  });
});

describe('sphereCircle', () => {
  it('is almost flat when small, exactly 2 at the equator and 0 at the far pole', () => {
    expect(sphereCircle(0.1).ratio).toBeCloseTo(Math.PI, 5);
    expect(sphereCircle(90).ratio).toBe(2);
    expect(sphereCircle(180).ratio).toBeCloseTo(0, 12);
    expect(() => sphereCircle(0)).toThrow('degrees');
  });

  it('agrees with a circle measured on the sphere itself', () => {
    for (const degrees of [10, 60, 90, 150]) {
      const a = (degrees * Math.PI) / 180;
      const edge = Array.from({ length: 5000 }, (_, i) => {
        const t = (2 * Math.PI * i) / 5000;
        return [Math.sin(a) * Math.cos(t), Math.sin(a) * Math.sin(t)] as const;
      });
      const { radius, circumference, ratio } = sphereCircle(degrees);
      expect(circumference).toBeCloseTo(perimeter(edge), 5);
      expect(ratio).toBeCloseTo(circumference / (2 * radius), 12);
    }
  });
});
