import { checkProof, type Deduction } from './proof';

/** a and b are free; c rests on both; x is false. */
const STEPS: readonly Deduction[] = [
  { id: 'a', needs: [] },
  { id: 'b', needs: [] },
  { id: 'c', needs: ['a', 'b'] },
  { id: 'x', needs: [], isFalse: true },
];

describe('checkProof', () => {
  it('accepts every order in which each line rests on earlier ones', () => {
    expect(checkProof(STEPS, ['a', 'b', 'c'])).toEqual({ kind: 'complete' });
    expect(checkProof(STEPS, ['b', 'a', 'c'])).toEqual({ kind: 'complete' });
  });

  it('points at the first line that rests on nothing yet', () => {
    expect(checkProof(STEPS, ['a', 'c', 'b'])).toEqual({ kind: 'gap', at: 1 });
    expect(checkProof(STEPS, ['c'])).toEqual({ kind: 'gap', at: 0 });
  });

  it('counts what is missing while everything so far follows', () => {
    expect(checkProof(STEPS, [])).toEqual({ kind: 'unfinished', left: 3 });
    expect(checkProof(STEPS, ['b'])).toEqual({ kind: 'unfinished', left: 2 });
    // Writing a line twice does not replace the missing one.
    expect(checkProof(STEPS, ['a', 'a'])).toEqual({ kind: 'unfinished', left: 2 });
  });

  it('never lets a false or unknown line through, even in a finished proof', () => {
    expect(checkProof(STEPS, ['a', 'b', 'c', 'x'])).toEqual({ kind: 'false', at: 3 });
    expect(checkProof(STEPS, ['?'])).toEqual({ kind: 'false', at: 0 });
  });
});
