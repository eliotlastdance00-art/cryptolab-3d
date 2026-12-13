export type LabId =
  | 'modular-arithmetic'
  | 'hashing'
  | 'merkle-tree'
  | 'proof-of-work'
  | 'elliptic-curves'
  | 'consensus'
  | 'zero-knowledge'
  | 'post-quantum';

export type LabStatus = 'available' | 'planned';

/** Delivery phase: 1 = MVP, 2 = advanced labs. */
export type Phase = 1 | 2;

/**
 * A lab's place in the course. Its words (title, topic, summary) live in the
 * locale files under `lab.<id>.*`, so the catalog stays language-free.
 */
export interface Lab {
  readonly id: LabId;
  readonly order: number;
  readonly phase: Phase;
  readonly status: LabStatus;
}
