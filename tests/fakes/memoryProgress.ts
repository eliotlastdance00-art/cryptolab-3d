import type { Attempt, LabId, ProgressRepository } from '@application/index';

/** In-memory ProgressRepository for tests in every layer. */
export class MemoryProgressRepository implements ProgressRepository {
  completed = new Set<LabId>();
  readonly attempts = new Map<string, Attempt>();

  constructor(completed: Iterable<LabId> = []) {
    this.completed = new Set(completed);
  }
  loadCompleted(): ReadonlySet<LabId> {
    return this.completed;
  }
  saveCompleted(completed: ReadonlySet<LabId>): void {
    this.completed = new Set(completed);
  }
  loadAttempts(): ReadonlyMap<string, Attempt> {
    return this.attempts;
  }
  saveAttempt(key: string, attempt: Attempt): void {
    this.attempts.set(key, attempt);
  }
}
