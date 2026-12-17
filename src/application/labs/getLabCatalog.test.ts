import { labById, LABS, type Lab } from './catalog';
import { findLab, getLabCatalog } from './getLabCatalog';

const lab = (over: Partial<Lab>): Lab => ({
  ...labById('hashing'),
  order: 1,
  status: 'planned',
  ...over,
});

describe('getLabCatalog', () => {
  const second = lab({ id: 'consensus', order: 2 });
  const first = lab({ order: 1 });
  const logic = lab({ id: 'counterexample-hunter', section: 'logic', order: 1 });

  it('groups labs by section in page order, and hides empty sections', () => {
    const { sections, labs } = getLabCatalog([second, first, logic]);
    expect(sections).toEqual([
      { id: 'logic', labs: [logic] },
      { id: 'cryptography', labs: [first, second] },
    ]);
    expect(labs).toEqual([logic, first, second]);
  });

  it('loses no lab of the real catalog', () => {
    expect(getLabCatalog().labs).toHaveLength(LABS.length);
  });

  it('gives every lab a well-formed MSC2020 code and unique question ids', () => {
    for (const { id, msc, checkpoints } of LABS) {
      expect(msc, id).toMatch(/^\d{2}[A-Z]\d{2}$/);
      expect(new Set(checkpoints.map((c) => c.id)).size, id).toBe(checkpoints.length);
    }
  });

  it('has unique ids, and numbers the labs of each section 1, 2, 3, …', () => {
    expect(new Set(LABS.map((l) => l.id)).size).toBe(LABS.length);
    for (const { id, labs } of getLabCatalog().sections)
      expect(
        labs.map((l) => l.order),
        id,
      ).toEqual(labs.map((_, i) => i + 1));
  });
});

describe('findLab', () => {
  it('finds a lab by id', () => {
    expect(findLab('merkle-tree')?.id).toBe('merkle-tree');
  });

  it('returns undefined for an unknown id', () => {
    expect(findLab('nope')).toBeUndefined();
  });
});
