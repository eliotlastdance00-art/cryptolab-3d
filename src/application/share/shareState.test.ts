import { LABS } from '../labs/catalog';
import type { LabId } from '../labs/Lab';
import { conforms, type ParamSpec, type ShareValue } from './schema';
import { SHARE_SCHEMAS } from './schemas';
import { decodeShareState, encodeShareState, MAX_SHARE_LENGTH, SHARE_VERSION } from './shareState';

/** A valid, non-trivial value for every kind of parameter. */
function sample(spec: ParamSpec): ShareValue {
  switch (spec.kind) {
    case 'int':
      return spec.max;
    case 'number':
      return (spec.min + spec.max) / 2;
    case 'text':
      return 'Aýna → Merdan: 5 BTC ✓'.slice(0, spec.maxLength);
    case 'oneOf':
      return spec.values.at(-1)!;
    case 'bool':
      return false;
    case 'list':
      return ['Gülşat → Döwlet: 1', 'ýüz'].slice(0, spec.maxItems);
  }
}

const raw = (payload: unknown) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(payload))))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

describe('share state', () => {
  it.each(LABS.map((l) => [l.id]))('%s: every parameter round-trips through a link', (lab) => {
    const params = Object.fromEntries(
      Object.entries(SHARE_SCHEMAS[lab as LabId]).map(([name, spec]) => [name, sample(spec)]),
    );
    const state = {
      lab: lab as LabId,
      params,
      step: 7,
      lang: 'en' as const,
      level: 'expert' as const,
    };
    const encoded = encodeShareState(state);
    expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/); // URL-safe, no padding
    expect(decodeShareState(lab as LabId, encoded)).toEqual({
      ok: true,
      value: { state, ignored: [] },
    });
  });

  it('never shares private keys, nonces or secrets', () => {
    const names = Object.values(SHARE_SCHEMAS).flatMap((s) => Object.keys(s));
    for (const secret of ['d', 'nonce', 'secret', 'secretText', 'privateKey'])
      expect(names).not.toContain(secret);
  });

  it('drops invalid or unknown parameters and keeps the rest', () => {
    const encoded = raw({
      v: SHARE_VERSION,
      lab: 'hashing',
      params: { a: 'ok', b: 'x'.repeat(5000), d: '7', evil: { $: 1 } },
      step: -3,
      lang: 'fr',
      level: 'god',
    });
    expect(decodeShareState('hashing', encoded)).toEqual({ ok: false, error: 'Link gaty uzyn.' });
    const shorter = raw({
      v: 1,
      lab: 'hashing',
      params: { a: 'ok', b: 3, d: '7' },
      step: -3,
      lang: 'fr',
    });
    expect(decodeShareState('hashing', shorter)).toEqual({
      ok: true,
      value: { state: { lab: 'hashing', params: { a: 'ok' } }, ignored: ['b', 'd'] },
    });
  });

  it('tolerates missing params', () => {
    const r = decodeShareState('hashing', raw({ v: 1, lab: 'hashing' }));
    expect(r).toEqual({ ok: true, value: { state: { lab: 'hashing', params: {} }, ignored: [] } });
  });

  it.each([
    ['not base64', '%%%'],
    ['not JSON', raw('x').slice(0, 2)],
    ['bad UTF-8', btoa(String.fromCharCode(0xff, 0xfe))],
  ])('fails gracefully on %s', (_name, encoded) => {
    const r = decodeShareState('hashing', encoded);
    expect(r.ok).toBe(false);
  });

  it('refuses other versions, other labs and non-objects with a message', () => {
    expect(decodeShareState('hashing', raw({ v: 2, lab: 'hashing' }))).toEqual({
      ok: false,
      error: 'Bu link köne ýa-da näbelli wersiýada: adaty sazlamalar ulanylýar.',
    });
    expect(decodeShareState('hashing', raw({ v: 1, lab: 'consensus' })).ok).toBe(false);
    expect(decodeShareState('hashing', raw([1, 2])).ok).toBe(false);
    expect(decodeShareState('hashing', 'a'.repeat(MAX_SHARE_LENGTH + 1)).ok).toBe(false);
  });

  it('validates each kind of parameter spec', () => {
    expect(conforms({ kind: 'int', min: 0, max: 3 }, 1.5)).toBe(false);
    expect(conforms({ kind: 'number', min: 0, max: 1 }, Number.NaN)).toBe(false);
    expect(conforms({ kind: 'number', min: 0, max: 1 }, 2)).toBe(false);
    expect(conforms({ kind: 'oneOf', values: ['a'] }, 'b')).toBe(false);
    expect(conforms({ kind: 'bool' }, 'true')).toBe(false);
    expect(conforms({ kind: 'list', maxItems: 2, maxLength: 3 }, ['a', 'b', 'c'])).toBe(false);
    expect(conforms({ kind: 'list', maxItems: 2, maxLength: 3 }, ['abcd'])).toBe(false);
    expect(conforms({ kind: 'list', maxItems: 2, maxLength: 3 }, [1])).toBe(false);
  });
});
