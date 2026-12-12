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

/** Narrows an indexed read that is in range by construction; throws if that assumption breaks. */
export function defined<T>(value: T | undefined, what: string): T {
  if (value === undefined) throw new DomainError(`${what} is missing`);
  return value;
}
