import { defined, DomainError, invariant } from './DomainError';

describe('invariant', () => {
  it('passes silently when the condition holds', () => {
    expect(() => invariant(true, 'never')).not.toThrow();
  });

  it('throws a DomainError with the given message otherwise', () => {
    expect(() => invariant(false, 'modulus must be > 1')).toThrow(DomainError);
    expect(() => invariant(0, 'modulus must be > 1')).toThrow('modulus must be > 1');
  });
});

describe('defined', () => {
  it('returns the value or throws a DomainError', () => {
    expect(defined(0, 'x')).toBe(0);
    expect(() => defined(undefined, 'node')).toThrow('node is missing');
  });
});
