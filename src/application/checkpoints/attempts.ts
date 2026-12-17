import { labById, type LabId } from '../labs/catalog';
import type { Attempt, ProgressRepository } from '../ports/ProgressRepository';
import { message } from '../shared/Message';
import { fail, ok, type MessageResult } from '../shared/Result';
import { grade, type Answer, type Challenge, type Checkpoint, type Graded } from './Checkpoint';

export const attemptKey = (lab: LabId, kind: 'checkpoint' | 'challenge', id: string) =>
  `${lab}/${kind}/${id}`;

const checkpointsFor = (lab: LabId): readonly Checkpoint[] => labById(lab).checkpoints;

export interface CheckpointView {
  readonly checkpoint: Checkpoint;
  /** Present once answered: the answer is locked and the truth revealed. */
  readonly attempt?: Attempt & Graded;
}

export interface CheckpointSummary {
  readonly answered: number;
  readonly correct: number;
  readonly total: number;
}

/** Use case: the lab's checkpoints with any locked answers revealed. */
export function labCheckpoints(repo: ProgressRepository, lab: LabId): readonly CheckpointView[] {
  const attempts = repo.loadAttempts();
  return checkpointsFor(lab).map((checkpoint) => {
    const attempt = attempts.get(attemptKey(lab, 'checkpoint', checkpoint.id));
    const graded = attempt?.answer != null ? grade(checkpoint, attempt.answer) : undefined;
    return attempt && graded ? { checkpoint, attempt: { ...attempt, ...graded } } : { checkpoint };
  });
}

export function summarizeCheckpoints(views: readonly CheckpointView[]): CheckpointSummary {
  const answered = views.filter((v) => v.attempt);
  return {
    answered: answered.length,
    correct: answered.filter((v) => v.attempt?.correct).length,
    total: views.length,
  };
}

/** Use case: lock an answer and reveal the truth. A locked answer cannot change. */
export function answerCheckpoint(
  repo: ProgressRepository,
  lab: LabId,
  checkpointId: string,
  answer: Answer,
): MessageResult<Graded> {
  const checkpoint = checkpointsFor(lab).find((c) => c.id === checkpointId);
  if (!checkpoint) return fail(message('checkpoint.error.notFound'));
  const key = attemptKey(lab, 'checkpoint', checkpointId);
  if (repo.loadAttempts().has(key)) return fail(message('checkpoint.error.locked'));
  const graded = grade(checkpoint, answer);
  if (!graded) return fail(message('checkpoint.error.badAnswer'));
  repo.saveAttempt(key, { answer, correct: graded.correct });
  return ok(graded);
}

/** Use case: remember that a challenge was met. Idempotent. */
export function markChallengeMet(repo: ProgressRepository, lab: LabId, id: string): void {
  const key = attemptKey(lab, 'challenge', id);
  if (!repo.loadAttempts().has(key)) repo.saveAttempt(key, { answer: null, correct: true });
}

/** Use case: check a challenge against the lab state and remember it when met. */
export function meetChallenge<S>(
  repo: ProgressRepository,
  lab: LabId,
  challenge: Challenge<S>,
  state: S,
): boolean {
  if (!challenge.check(state)) return false;
  markChallengeMet(repo, lab, challenge.id);
  return true;
}

export const isChallengeMet = (repo: ProgressRepository, lab: LabId, id: string) =>
  repo.loadAttempts().has(attemptKey(lab, 'challenge', id));
