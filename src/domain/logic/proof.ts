/** One line of a proof, and the lines that must already stand above it. */
export interface Deduction {
  readonly id: string;
  readonly needs: readonly string[];
  /** A false statement mixed in on purpose: it belongs nowhere. */
  readonly isFalse?: boolean;
}

export type ProofCheck =
  | { readonly kind: 'complete' }
  /** Everything so far follows, but steps are missing. */
  | { readonly kind: 'unfinished'; readonly left: number }
  /** The line at `at` rests on something that is not above it. */
  | { readonly kind: 'gap'; readonly at: number }
  | { readonly kind: 'false'; readonly at: number };

/**
 * Checks an arrangement line by line and reports the first problem. Any order
 * in which every line rests on earlier ones is right, not just the textbook's.
 */
export function checkProof(steps: readonly Deduction[], order: readonly string[]): ProofCheck {
  const byId = new Map(steps.map((step) => [step.id, step]));
  const proved = new Set<string>();
  for (const [at, id] of order.entries()) {
    const step = byId.get(id);
    if (!step || step.isFalse) return { kind: 'false', at };
    if (step.needs.some((need) => !proved.has(need))) return { kind: 'gap', at };
    proved.add(id);
  }
  const left = steps.filter((step) => !step.isFalse && !proved.has(step.id)).length;
  return left === 0 ? { kind: 'complete' } : { kind: 'unfinished', left };
}
