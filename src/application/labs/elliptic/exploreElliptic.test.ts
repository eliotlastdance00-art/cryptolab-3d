import {
  CURVE_PRESETS,
  exploreAddition,
  exploreCurve,
  exploreScalar,
  formatPoint,
  MAX_SCALAR,
  toyEcdsa,
} from './exploreElliptic';

const value = <T>(r: { ok: boolean; value?: T; error?: string }): T => {
  if (!r.ok) throw new Error(r.error);
  return r.value as T;
};
const PAAR = 'paar-17';

describe('presets', () => {
  it.each(CURVE_PRESETS.map((c) => [c.id, c.n]))('%s has %i points incl. 𝒪', (id, n) => {
    expect(value(exploreCurve(id)).order).toBe(n);
  });

  it('rejects unknown curves everywhere', () => {
    expect(exploreCurve('x').ok).toBe(false);
    expect(exploreAddition('x', 0, 0).ok).toBe(false);
    expect(exploreScalar('x', 0, 1).ok).toBe(false);
    expect(toyEcdsa('x', 1, 'm', 1).ok).toBe(false);
  });
});

describe('exploreAddition', () => {
  const pts = value(exploreCurve(PAAR)).points;
  const idx = (x: number, y: number) => pts.findIndex((q) => q.x === x && q.y === y);

  it('doubles with the tangent: (5,1) + (5,1) = (6,3)', () => {
    const v = value(exploreAddition(PAAR, idx(5, 1), idx(5, 1)));
    expect(v).toMatchObject({
      kind: 'tangent',
      R: { x: 6, y: 3 },
      minusR: { x: 6, y: 14 },
      lambda: 13,
    });
    expect(v.intercept).toBe((1 - 13 * 5 + 17 * 10) % 17);
    expect(v.lines[0]).toContain('3x²');
  });

  it('adds with the chord', () => {
    const v = value(exploreAddition(PAAR, idx(5, 1), idx(6, 3)));
    expect(v).toMatchObject({ kind: 'chord', R: { x: 10, y: 6 } });
    expect(v.lines[0]).toContain('y₂ − y₁');
  });

  it('P + (−P) = 𝒪 via a vertical line', () => {
    const v = value(exploreAddition(PAAR, idx(5, 1), idx(5, 16)));
    expect(v).toMatchObject({ kind: 'inverse', R: null });
    expect(v.lambda).toBeUndefined();
    expect(formatPoint(v.R)).toBe('𝒪');
  });

  it('requires valid points', () => {
    expect(exploreAddition(PAAR, -1, 0).ok).toBe(false);
  });
});

describe('exploreScalar', () => {
  it('walks the orbit and reaches 𝒪 at the group order', () => {
    const v = value(exploreScalar(PAAR, 0, 19));
    expect(v.order).toBe(19);
    expect(v.orbit).toHaveLength(19);
    expect(v.orbit[18]).toBeNull();
    expect(v.result).toBeNull();
    expect(v.binary).toBe('10011');
  });

  it('labels each double-and-add step', () => {
    const v = value(exploreScalar(PAAR, 0, 5));
    expect(v.trace.map((st) => st.labelKey)).toEqual([
      'ec.start',
      'ec.double',
      'ec.add',
      'ec.double',
      'ec.double',
      'ec.add',
    ]);
    expect(v.tracePoints[0]).toBeNull();
    expect(v.tracePoints.at(-1)).toEqual(v.result);
    expect(formatPoint(v.result)).toBe(formatPoint(v.orbit[4] ?? null));
  });

  it('validates k and the point', () => {
    expect(exploreScalar(PAAR, 0, 0).ok).toBe(false);
    expect(exploreScalar(PAAR, 0, MAX_SCALAR + 1).ok).toBe(false);
    expect(exploreScalar(PAAR, 99, 3).ok).toBe(false);
  });
});

describe('toyEcdsa', () => {
  it('signs and verifies, and fails for a tampered message', () => {
    const good = value(toyEcdsa('mini-secp-97', 23, 'Aýna → Merdan: 5 BTC', 31));
    expect(good.valid).toBe(true);
    expect(good.r).toBeGreaterThan(0);
    expect(good.zHex).toHaveLength(16);
    const bad = value(
      toyEcdsa('mini-secp-97', 23, 'Aýna → Merdan: 5 BTC', 31, 'Aýna → Merdan: 50 BTC'),
    );
    expect(bad.r).toBe(good.r);
    expect(bad.checkedZ).not.toBe(good.z);
  });

  it('validates key and nonce', () => {
    expect(toyEcdsa(PAAR, 0, 'm', 1).ok).toBe(false);
    expect(toyEcdsa(PAAR, 1, 'm', 19).ok).toBe(false);
  });

  it('asks for another nonce when r or s is zero', () => {
    let msg: string | undefined;
    for (let k = 1; k < 19 && !msg; k++)
      for (let i = 0; i < 200 && !msg; i++) {
        const r = toyEcdsa(PAAR, 3, `m${i}`, k);
        if (!r.ok) msg = r.error;
      }
    expect(msg).toContain('Başga k');
  });
});
