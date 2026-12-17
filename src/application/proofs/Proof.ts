import { checkProof, type ProofCheck, type Deduction } from '@domain/logic';
import { message, type Message } from '../shared/Message';

/** A ready-made line the learner puts in its place. */
export interface ProofLine extends Deduction {
  readonly text: Message;
  /** Why the line follows; for a false line, why it is false. */
  readonly reason: Message;
}

/** The lines of one proof, listed in the order the learner first sees them: not a solution. */
export type Proof = readonly ProofLine[];

export interface ProofFeedback {
  readonly check: ProofCheck;
  readonly text: Message;
}

/** Use case: check the learner's arrangement and say what is wrong, without giving the answer. */
export function reviewProof(proof: Proof, order: readonly string[]): ProofFeedback {
  const check = checkProof(proof, order);
  switch (check.kind) {
    case 'complete':
      return { check, text: message('proof.complete') };
    case 'unfinished':
      return { check, text: message('proof.unfinished', { left: check.left }) };
    case 'gap':
      return { check, text: message('proof.gap', { line: check.at + 1 }) };
    case 'false':
      return { check, text: message('proof.false', { line: check.at + 1 }) };
  }
}
