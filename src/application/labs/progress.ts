import type { ProgressRepository } from '../ports/ProgressRepository';
import type { Lab, LabId } from './catalog';

export interface ProgressSummary {
  readonly completed: number;
  readonly total: number;
  readonly percent: number;
}

/** Use case: mark a lab finished. Idempotent. */
export function completeLab(repo: ProgressRepository, id: LabId): ReadonlySet<LabId> {
  const next = new Set(repo.loadCompleted());
  next.add(id);
  repo.saveCompleted(next);
  return next;
}

export function summarizeProgress(
  completed: ReadonlySet<LabId>,
  labs: readonly Lab[],
): ProgressSummary {
  const total = labs.length;
  const done = labs.filter((l) => completed.has(l.id)).length;
  return { completed: done, total, percent: total === 0 ? 0 : Math.round((done / total) * 100) };
}
