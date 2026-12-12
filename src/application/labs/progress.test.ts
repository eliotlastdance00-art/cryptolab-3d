import type { ProgressRepository } from '../ports/ProgressRepository';
import type { LabId } from './Lab';
import { LABS } from './catalog';
import { completeLab, summarizeProgress } from './progress';

class FakeRepo implements ProgressRepository {
  saved: ReadonlySet<LabId> = new Set();
  loadCompleted() {
    return this.saved;
  }
  saveCompleted(c: ReadonlySet<LabId>) {
    this.saved = c;
  }
}

describe('completeLab', () => {
  it('persists the completed lab and is idempotent', () => {
    const repo = new FakeRepo();
    completeLab(repo, 'hashing');
    completeLab(repo, 'hashing');
    expect([...repo.saved]).toEqual(['hashing']);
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
