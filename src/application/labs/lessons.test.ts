import { labById, LABS, type Lab, type LabId } from './catalog';
import type { LabManifest } from './Lab';
import { findNextUnfinished, getLessonContext } from './lessons';

const ids = (labs: readonly Lab[]) => labs.map((lab) => lab.id);

/** Everything wrong with the learning order of a catalog, as readable lines. */
function orderProblems(labs: readonly LabManifest[]): string[] {
  const byId = new Map(labs.map((lab) => [lab.id, lab]));
  const reaches = (from: string, target: string, seen = new Set<string>()): boolean =>
    (byId.get(from)?.needs ?? []).some((need) => {
      if (need === target) return true;
      if (seen.has(need)) return false;
      seen.add(need);
      return reaches(need, target, seen);
    });
  return labs.flatMap((lab) => [
    ...(reaches(lab.id, lab.id) ? [`${lab.id} needs itself`] : []),
    ...lab.needs.flatMap((id) => {
      const need = byId.get(id);
      if (!need) return [`${lab.id} needs unknown ${id}`];
      const late = need.section === lab.section && need.order >= lab.order;
      return late ? [`${lab.id} comes before ${id}`] : [];
    }),
  ]);
}

describe('the learning order', () => {
  const lab = (id: string, order: number, needs: string[], section: Lab['section'] = 'logic') => ({
    ...(labById('hashing') as LabManifest),
    id,
    order,
    needs,
    section,
  });

  it('is sound in the real catalog', () => {
    expect(orderProblems(LABS)).toEqual([]);
  });

  it('never goes back to an easier lab inside a section', () => {
    const rank = { intro: 0, core: 1, deep: 2 };
    for (const { id } of LABS) {
      const { next } = getLessonContext(labById(id));
      if (next)
        expect(rank[next.difficulty], id).toBeGreaterThanOrEqual(rank[labById(id).difficulty]);
    }
  });

  it('rejects an unknown lab, a cycle, and a lab placed before one it needs', () => {
    expect(orderProblems([lab('a', 1, ['ghost'])])).toEqual(['a needs unknown ghost']);
    expect(orderProblems([lab('a', 1, ['b']), lab('b', 2, [])])).toEqual(['a comes before b']);
    // Across sections there is no common order, so only the cycle check can see this.
    expect(orderProblems([lab('a', 1, ['b']), lab('b', 1, ['a'], 'numbers')])).toEqual([
      'a needs itself',
      'b needs itself',
    ]);
  });

  it('accepts a lab that needs one from another section', () => {
    expect(orderProblems([lab('a', 1, ['b']), lab('b', 5, [], 'numbers')])).toEqual([]);
  });
});

describe('getLessonContext', () => {
  it('gives the labs it builds on and the next lesson', () => {
    const { course, needs, next } = getLessonContext(labById('proof-of-work'));
    expect(course.id).toBe('cryptography');
    expect(ids(needs)).toEqual(['hashing']);
    expect(next?.id).toBe('consensus');
  });

  it('has no next lesson at the end of a section, only other sections', () => {
    const { next, otherCourses } = getLessonContext(labById('post-quantum'));
    expect(next).toBeUndefined();
    expect(otherCourses.map(({ id }) => id)).toEqual(['logic', 'numbers', 'shapes']);
  });

  it('skips a lab that cannot be opened yet', () => {
    const source = LABS.map((l): Lab => (l.id === 'hashing' ? { ...l, status: 'planned' } : l));
    expect(getLessonContext(labById('modular-arithmetic'), source).next?.id).toBe('merkle-tree');
  });
});

describe('findNextUnfinished', () => {
  const labs = (['modular-arithmetic', 'hashing', 'merkle-tree'] as const).map(labById);
  const after = (...done: LabId[]) => findNextUnfinished(new Set(done), labs)?.id;

  it('is the first lab, then the first gap, then nothing', () => {
    expect(after()).toBe('modular-arithmetic');
    expect(after('modular-arithmetic', 'merkle-tree')).toBe('hashing');
    expect(after('modular-arithmetic', 'hashing', 'merkle-tree')).toBeUndefined();
  });
});
