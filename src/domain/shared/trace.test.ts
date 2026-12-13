import { indexRange, parseTrace, serializeTrace, type Step } from './trace';

describe('trace helpers', () => {
  it('builds half-open ranges', () => {
    expect(indexRange(4, 4)).toEqual({ start: 4, end: 8 });
  });

  it('round-trips a trace with bigints through JSON', () => {
    const trace: Step[] = [
      {
        id: 's',
        labelKey: 'k',
        state: { x: 2n ** 255n, n: 3, h: 'ab' },
        highlight: [indexRange(0, 1)],
      },
    ];
    const json = serializeTrace(trace);
    expect(json).toContain('"$bigint"');
    expect(parseTrace(json)).toEqual(trace);
  });
});
