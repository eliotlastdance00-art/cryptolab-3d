import type { LabId } from '../labs/Lab';

/** Port: where learner progress is persisted. Implemented in infrastructure. */
export interface ProgressRepository {
  loadCompleted(): ReadonlySet<LabId>;
  saveCompleted(completed: ReadonlySet<LabId>): void;
}
