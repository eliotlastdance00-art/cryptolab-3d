import { labById, LABS, type Lab } from './catalog';
import { findLab, getLabCatalog } from './getLabCatalog';

const lab = (over: Partial<Lab>): Lab => ({
  ...labById('hashing'),
  order: 1,
  status: 'planned',
  ...over,
});

describe('getLabCatalog', () => {
  it('sorts labs by learning order', () => {
    const { labs } = getLabCatalog([lab({ id: 'consensus', order: 2 }), lab({ order: 1 })]);
    expect(labs.map((l) => l.order)).toEqual([1, 2]);
  });

  it('groups labs by phase', () => {
    const { byPhase } = getLabCatalog([
      lab({ phase: 1, order: 1 }),
      lab({ id: 'consensus', phase: 2, order: 2 }),
    ]);
    expect(byPhase.get(1)).toHaveLength(1);
    expect(byPhase.get(2)?.[0]?.id).toBe('consensus');
  });

  it('gives every lab a well-formed MSC2020 code and unique question ids', () => {
    for (const { id, msc, checkpoints } of LABS) {
      expect(msc, id).toMatch(/^\d{2}[A-Z]\d{2}$/);
      expect(new Set(checkpoints.map((c) => c.id)).size, id).toBe(checkpoints.length);
    }
  });

  it('has a unique id and order for every lab in the real catalog', () => {
    expect(new Set(LABS.map((l) => l.id)).size).toBe(LABS.length);
    expect(new Set(LABS.map((l) => l.order)).size).toBe(LABS.length);
  });
});

describe('findLab', () => {
  it('finds a lab by id', () => {
    expect(findLab('merkle-tree')?.order).toBe(3);
  });

  it('returns undefined for an unknown id', () => {
    expect(findLab('nope')).toBeUndefined();
  });
});
