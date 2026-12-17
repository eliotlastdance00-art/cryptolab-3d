import { findCounterexample, integersFrom } from './search';

describe('findCounterexample', () => {
  it('stops at the first case that fails', () => {
    const seen: bigint[] = [];
    const outcome = findCounterexample(
      integersFrom(1n),
      (n) => {
        seen.push(n);
        return n * n < 50n;
      },
      100,
    );
    expect(outcome).toEqual({ kind: 'counterexample', at: 8n, tried: 8 });
    expect(seen.at(-1)).toBe(8n);
  });

  it('reports the exact case it reached when it finds nothing', () => {
    expect(findCounterexample(integersFrom(5n), () => true, 10)).toEqual({
      kind: 'none',
      last: 14n,
      tried: 10,
      exhausted: false,
    });
  });

  it('knows when a finite domain was checked completely, even exactly at the limit', () => {
    const all = { kind: 'none', last: 3, tried: 3, exhausted: true };
    expect(findCounterexample([1, 2, 3], () => true, 10)).toEqual(all);
    expect(findCounterexample([1, 2, 3], () => true, 3)).toEqual(all);
    expect(findCounterexample([1, 2, 3], () => true, 2)).toMatchObject({ exhausted: false });
  });

  it('a claim about nothing holds, with no last case', () => {
    expect(findCounterexample([], () => false, 1)).toEqual({
      kind: 'none',
      last: undefined,
      tried: 0,
      exhausted: true,
    });
  });

  it('finds a counterexample sitting exactly on the limit, and not one past it', () => {
    const below = (n: bigint) => n < 10n;
    expect(findCounterexample(integersFrom(1n), below, 10)).toMatchObject({ at: 10n });
    expect(findCounterexample(integersFrom(1n), below, 9)).toMatchObject({
      kind: 'none',
      last: 9n,
    });
  });

  it.each([0, -1, 1.5, Infinity])('refuses the limit %s: a search must end', (limit) => {
    expect(() => findCounterexample([1], () => true, limit)).toThrow('limit');
  });
});
