import { describeStatus } from '../../claims/Claim';
import { HUNTER_CLAIMS, PELL_COUNTEREXAMPLE, type HunterClaim } from './claims';
import {
  asksVerdict,
  foundCounterexample,
  isSettled,
  judgePrediction,
  NEW_HUNT,
  parseWhole,
  searchCases,
  tryCase,
  type Hunt,
} from './hunt';

const claim = (id: string): HunterClaim => HUNTER_CLAIMS.find((c) => c.id === id)!;
const must = (r: ReturnType<typeof tryCase>): Hunt => {
  if (!r.ok) throw new Error(r.error.key);
  return r.value;
};

describe('the five claims', () => {
  it('end as broken, broken, broken, proved, open', () => {
    expect(HUNTER_CLAIMS.map((c) => c.status.kind)).toEqual([
      'refuted',
      'refuted',
      'refuted',
      'proved',
      'conjecture',
    ]);
    for (const c of HUNTER_CLAIMS) {
      expect(c.source.url).toMatch(/^https:\/\//);
      expect(c.maxCase).toBeGreaterThanOrEqual(c.from);
    }
  });

  it.each(HUNTER_CLAIMS)('$id: its status agrees with its own check', (c) => {
    if (c.status.kind === 'refuted') {
      expect(c.holds(c.status.counterexample)).toBe(false);
      expect(c.status.counterexample).toBeLessThanOrEqual(c.maxCase);
    }
    const evidence = must(searchCases(c, NEW_HUNT)).evidence;
    if (evidence?.kind === 'refuted') expect(c.status).toMatchObject(evidence);
    // Only the 29-digit one is out of the computer's reach.
    else if (c.status.kind === 'refuted') expect(c.id).toBe('pell');
  });

  it('991n² + 1: the known counterexample is the smallest one', () => {
    // Every solution of x² − 991y² = 1 is a convergent of √991, so walk them in order.
    let [m, d, a] = [0n, 1n, 31n];
    let [x0, x1, y0, y1] = [1n, 31n, 0n, 1n];
    while (x1 * x1 - 991n * y1 * y1 !== 1n) {
      m = d * a - m;
      d = (991n - m * m) / d;
      a = (31n + m) / d;
      [x0, x1] = [x1, a * x1 + x0];
      [y0, y1] = [y1, a * y1 + y0];
    }
    expect(y1).toBe(PELL_COUNTEREXAMPLE);
    expect(claim('pell').look(y1).text.params).toEqual({ root: x1 });
    // "About 380 billion years" at a billion numbers a second.
    expect(Math.floor(Number(y1) / 1e9 / 31_557_600 / 1e9)).toBe(382);
  });
});

describe('look', () => {
  it('draws a prime as one row and a composite as a rectangle', () => {
    const { look } = claim('euler');
    expect(look(0n).picture).toEqual({ kind: 'rectangle', rows: 1n, columns: 41n });
    expect(look(40n).picture).toEqual({ kind: 'rectangle', rows: 41n, columns: 41n });
    expect(look(40n).text.params).toMatchObject({ value: 1681n, rows: 41n, columns: 41n });
  });

  it('puts 991n² + 1 strictly between two squares, or exactly on one', () => {
    const { look } = claim('pell');
    for (const n of [1n, 2n, 777n, 10n ** 30n]) {
      const { picture } = look(n);
      if (picture.kind !== 'between') throw new Error(picture.kind);
      expect(picture.at).toBeGreaterThan(0);
      expect(picture.at).toBeLessThan(1);
    }
    expect(look(PELL_COUNTEREXAMPLE).picture).toMatchObject({ at: 0 });
  });

  it('draws the other three', () => {
    expect(claim('circle').look(6n)).toMatchObject({
      text: { params: { n: 6n, regions: 31, expected: 32n } },
      picture: { kind: 'circle' },
    });
    expect(claim('odds').look(5n)).toMatchObject({
      text: { params: { sum: 25n, last: 9n } },
      picture: { kind: 'layers', count: 5 },
    });
    const { text, picture } = claim('collatz').look(27n);
    expect(text.params).toEqual({ n: 27n, steps: 111, peak: 9232n });
    if (picture.kind !== 'walk') throw new Error(picture.kind);
    expect(Math.max(...picture.heights)).toBe(1);
    expect(picture.heights.at(-1)).toBe(0);
    expect(claim('collatz').look(1n).picture).toEqual({ kind: 'walk', heights: [0] });
  });
});

describe('a hunt', () => {
  it('ends when the learner breaks the claim by hand', () => {
    let hunt = must(tryCase(claim('circle'), NEW_HUNT, 5n));
    expect(isSettled(hunt)).toBe(false);
    hunt = must(tryCase(claim('circle'), hunt, 6n));
    hunt = must(tryCase(claim('circle'), hunt, 5n));
    expect(hunt.trials).toEqual([
      { n: 6n, breaks: true },
      { n: 5n, breaks: false },
    ]);
    expect(foundCounterexample(hunt) && isSettled(hunt)).toBe(true);
    expect(asksVerdict(hunt)).toBe(false);
  });

  it('asks what a search is worth before telling the truth', () => {
    const hunt = must(searchCases(claim('odds'), NEW_HUNT));
    expect(hunt.evidence).toEqual({ kind: 'checked', from: 1n, upTo: 1000n });
    expect(asksVerdict(hunt)).toBe(true);
    expect(isSettled(hunt)).toBe(false);
    expect(isSettled({ ...hunt, verdict: 'proved' })).toBe(true);
    expect(describeStatus(claim('odds').status).key).toBe('claim.status.proved');
  });

  it('refuses numbers outside the claim and leaves the hunt alone', () => {
    expect(tryCase(claim('circle'), NEW_HUNT, 11n)).toMatchObject({
      ok: false,
      error: { params: { from: 1n, to: 10n } },
    });
  });

  it('judges a prediction only where the answer is known', () => {
    expect(judgePrediction(claim('circle'), 'fails')).toBe('right');
    expect(judgePrediction(claim('circle'), 'always')).toBe('wrong');
    expect(judgePrediction(claim('odds'), 'always')).toBe('right');
    expect(judgePrediction(claim('odds'), 'fails')).toBe('wrong');
    expect(judgePrediction(claim('odds'), 'unsure')).toBe('unsure');
    expect(judgePrediction(claim('collatz'), 'always')).toBe('open');
  });

  it('reads numbers the way people write them', () => {
    expect(parseWhole(' 1 681 ')).toBe(1681n);
    expect(parseWhole('1,681')).toBe(1681n);
    expect(parseWhole(String(PELL_COUNTEREXAMPLE))).toBe(PELL_COUNTEREXAMPLE);
    for (const bad of ['', 'x', '-3', '1e5', '9'.repeat(41)])
      expect(parseWhole(bad)).toBeUndefined();
  });
});
