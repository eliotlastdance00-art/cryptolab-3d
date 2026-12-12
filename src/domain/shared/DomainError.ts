/** Raised when a mathematical invariant is violated (e.g. modulus <= 1). */
export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DomainError';
  }
}

export function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new DomainError(message);
}
