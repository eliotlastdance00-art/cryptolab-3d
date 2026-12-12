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

export interface Lab {
  readonly id: LabId;
  readonly order: number;
  readonly title: string;
  readonly mathTopic: string;
  readonly summary: string;
  readonly phase: Phase;
  readonly status: LabStatus;
}
