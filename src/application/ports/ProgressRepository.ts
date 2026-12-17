import type { Answer } from '../checkpoints/Checkpoint';
import type { LabId } from '../labs/catalog';

/** A locked checkpoint answer, or a met challenge (answer null). */
export interface Attempt {
  readonly answer: Answer | null;
  readonly correct: boolean;
}

/** Port: where learner progress is persisted. Implemented in infrastructure. */
export interface ProgressRepository {
  loadCompleted(): ReadonlySet<LabId>;
  saveCompleted(completed: ReadonlySet<LabId>): void;
  /** Attempts keyed by `${labId}/${kind}/${id}` (see attemptKey). */
  loadAttempts(): ReadonlyMap<string, Attempt>;
  saveAttempt(key: string, attempt: Attempt): void;
}
