import { chordRegions } from '@domain/counting';
import { eulerPolynomial, isPrime } from '@domain/numbers';
import { message } from '../shared/Message';
import {
  breaksClaim,
  describeStatus,
  testClaim,
  type ClaimStatus,
  type Evidence,
  type IntegerClaim,
} from './Claim';

const claim = (over: Partial<IntegerClaim>): IntegerClaim => ({
  id: 'test',
  statement: message('test.statement'),
  status: { kind: 'conjecture', source: { label: 'test', url: 'https://example.org' } },
  from: 0n,
  holds: () => true,
  maxCases: 1000,
  maxCase: 5000n,
  ...over,
});
const EULER = claim({ holds: (n) => isPrime(eulerPolynomial(n)) });
const DOUBLING = claim({ from: 1n, holds: (n) => chordRegions(Number(n)) === 2 ** Number(n - 1n) });

describe('testClaim', () => {
  it('n² + n + 41: forty cases hold, and the next one breaks it', () => {
    expect(testClaim(EULER, 39n)).toEqual({
      ok: true,
      value: { kind: 'checked', from: 0n, upTo: 39n },
    });
    for (const upTo of [40n, 999n])
      expect(testClaim(EULER, upTo)).toEqual({
        ok: true,
        value: { kind: 'refuted', counterexample: 40n },
      });
  });

  it('circle regions double up to five points, and six break it', () => {
    expect(testClaim(DOUBLING, 5n)).toMatchObject({ value: { kind: 'checked', upTo: 5n } });
    expect(testClaim(DOUBLING, 6n)).toMatchObject({
      value: { kind: 'refuted', counterexample: 6n },
    });
  });

  it('refuses a range that is empty or too long, and names the one it accepts', () => {
    const error = message('claim.error.range', { from: 1n, to: 1000n });
    expect(testClaim(DOUBLING, 0n)).toEqual({ ok: false, error });
    expect(testClaim(DOUBLING, 1001n)).toEqual({ ok: false, error });
    expect(testClaim(claim({ from: 1n }), 1000n).ok).toBe(true);
  });

  it('cannot return "proved": that is a type error', () => {
    const evidence: Evidence = { kind: 'checked', from: 0n, upTo: 39n };
    // @ts-expect-error evidence from cases is never a proof
    const proved: Extract<ClaimStatus, { kind: 'proved' }> = evidence;
    expect(proved.kind).toBe('checked');
  });
});

describe('breaksClaim', () => {
  it('judges one case the learner picked', () => {
    expect(breaksClaim(EULER, 40n)).toEqual({ ok: true, value: true });
    expect(breaksClaim(EULER, 39n)).toEqual({ ok: true, value: false });
  });

  it('refuses a number outside the claim, or too large to check quickly', () => {
    const error = message('claim.error.range', { from: 1n, to: 5000n });
    expect(breaksClaim(DOUBLING, 0n)).toEqual({ ok: false, error });
    expect(breaksClaim(DOUBLING, 5001n)).toEqual({ ok: false, error });
  });
});

describe('describeStatus', () => {
  const source = { label: 's', url: 'https://example.org' };
  it('has its own words for each status, and gives a search its exact bound', () => {
    const statuses: ClaimStatus[] = [
      { kind: 'proved', proof: message('test.proof'), source },
      { kind: 'checked', from: 0n, upTo: 39n },
      { kind: 'refuted', counterexample: 40n },
      { kind: 'conjecture', source },
      { kind: 'myth', source },
    ];
    const messages = statuses.map(describeStatus);
    expect(messages.map((m) => m.key)).toEqual(statuses.map((s) => `claim.status.${s.kind}`));
    expect(messages[1]?.params).toEqual({ from: 0n, upTo: 39n });
    expect(messages[2]?.params).toEqual({ n: 40n });
  });
});
