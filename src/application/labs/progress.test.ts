import { MemoryProgressRepository } from '../../../tests/fakes/memoryProgress';
import { labById, type LabId } from './catalog';
import { completeLab, summarizeProgress } from './progress';

describe('completeLab', () => {
  it('persists the completed lab and is idempotent', () => {
    const repo = new MemoryProgressRepository();
    completeLab(repo, 'hashing');
    completeLab(repo, 'hashing');
    expect([...repo.completed]).toEqual(['hashing']);
  });
});

describe('summarizeProgress', () => {
  it('computes completed count and percentage', () => {
    const labs = (['hashing', 'merkle-tree', 'consensus'] as const).map(labById);
    const s = summarizeProgress(new Set<LabId>(['hashing', 'zero-knowledge']), labs);
    expect(s).toEqual({ completed: 1, total: 3, percent: 33 });
  });

  it('handles an empty catalog', () => {
    expect(summarizeProgress(new Set(), []).percent).toBe(0);
  });
});
