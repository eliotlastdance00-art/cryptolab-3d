import type { Message } from '../shared/Message';

/**
 * Retrieval practice: the learner commits to a prediction, the answer locks,
 * then the computed truth is revealed with an explanation.
 *
 * Checkpoints are self-contained scenarios. The truth is computed by the
 * same use cases the lab runs, never typed in by hand, so the question and
 * the lab can never disagree.
 */
export type Answer = number | boolean | string;

interface Base<T extends Answer> {
  /** Stable id, unique within its lab (stored in progress). */
  readonly id: string;
  readonly prompt: Message;
  readonly truth: () => T;
  /** Shown after the answer locks; receives the computed truth. */
  readonly explain: (truth: T) => Message;
}

export interface NumberCheckpoint extends Base<number> {
  readonly kind: 'number';
  /** Defaults to exact equality with the truth. */
  readonly accepts?: (answer: number, truth: number) => boolean;
}

export interface BoolCheckpoint extends Base<boolean> {
  readonly kind: 'bool';
}

export interface ChoiceCheckpoint extends Base<string> {
  readonly kind: 'choice';
  readonly choices: readonly { readonly id: string; readonly label: Message }[];
}

export type Checkpoint = NumberCheckpoint | BoolCheckpoint | ChoiceCheckpoint;

/** A goal checked live against the lab's own state ("enhanced simulation"). */
export interface Challenge<S> {
  readonly id: string;
  readonly goal: Message;
  readonly check: (state: S) => boolean;
}

export interface Graded {
  readonly correct: boolean;
  readonly truth: Answer;
  readonly explanation: Message;
}

/** Accepts |answer − target| ≤ margin (e.g. "about half of 256 bits"). */
export const within =
  (target: number, margin: number) =>
  (answer: number): boolean =>
    Math.abs(answer - target) <= margin;

export function grade(checkpoint: Checkpoint, answer: Answer): Graded | undefined {
  switch (checkpoint.kind) {
    case 'number': {
      if (typeof answer !== 'number' || !Number.isFinite(answer)) return undefined;
      const truth = checkpoint.truth();
      const accepts = checkpoint.accepts ?? ((a, t) => a === t);
      return { correct: accepts(answer, truth), truth, explanation: checkpoint.explain(truth) };
    }
    case 'bool': {
      if (typeof answer !== 'boolean') return undefined;
      const truth = checkpoint.truth();
      return { correct: answer === truth, truth, explanation: checkpoint.explain(truth) };
    }
    case 'choice': {
      if (typeof answer !== 'string' || !checkpoint.choices.some((c) => c.id === answer))
        return undefined;
      const truth = checkpoint.truth();
      return { correct: answer === truth, truth, explanation: checkpoint.explain(truth) };
    }
  }
}
