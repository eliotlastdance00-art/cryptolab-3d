import { MemoryProgressRepository } from '../../../tests/fakes/memoryProgress';
import type { LabId } from './Lab';
import { LABS } from './catalog';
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
    const s = summarizeProgress(new Set<LabId>(['hashing', 'merkle-tree']), LABS);
    expect(s).toEqual({ completed: 2, total: 8, percent: 25 });
  });

  it('handles an empty catalog', () => {
    expect(summarizeProgress(new Set(), []).percent).toBe(0);
  });
});
