import { HEADER_PRESETS, inspectHeader } from './inspectHeader';

const value = <T>(r: { ok: boolean; value?: T; error?: string }): T => {
  if (!r.ok) throw new Error(r.error);
  return r.value as T;
};
const field = (v: ReturnType<typeof view>, key: string) => v.fields.find((f) => f.key === key)!;
const view = (id: string) => value(inspectHeader(HEADER_PRESETS.find((p) => p.id === id)!.hex));

describe('inspectHeader', () => {
  it('explains every genesis field', () => {
    const v = view('genesis');
    expect(v.fields.map((f) => f.label)).toEqual([
      'Wersiýa',
      'Öňki blogyň hash-y',
      'Merkle kök',
      'Wagt',
      'Kynlyk (nBits)',
      'Nonce',
    ]);
    expect(field(v, 'prevBlock').meaning).toMatch(/genesis-den öň/);
    expect(field(v, 'merkleRoot')).toMatchObject({
      reversed: true,
      displayHex: '4a5e1e4baab89f3a32518a88c31bc87f618f76673e2cc77ab2127b7afdeda33b',
    });
    expect(field(v, 'time').meaning).toContain('2009-01-03 18:15:05 UTC');
    expect(field(v, 'bits').meaning).toContain('0x1d00ffff → target 00000000ffff…');
    expect(field(v, 'nonce').meaning).toContain('2,083,236,893');
    expect(field(v, 'version').meaning).toMatch(/^1 \(0x1\)/);
    expect(v.hash).toBe('000000000019d6689c085ae165831e934ff763ae46a2a6c172b3f1b60a8ce26f');
    expect(v.valid).toBe(true);
  });

  it('checks a modern header against its own target', () => {
    const v = view('979845');
    expect(v.hash).toBe('00000000000000000001a4f75ca6f7f2dec27ba6c7da25acdad716086d86f128');
    expect(field(v, 'prevBlock').meaning).toMatch(/öňki bloga/);
    expect(v.valid).toBe(true);
  });

  it('flags a header whose nonce no longer meets the target', () => {
    const hex = HEADER_PRESETS[0]!.hex.slice(0, -8) + '00000000';
    expect(value(inspectHeader(hex)).valid).toBe(false);
  });

  it('accepts whitespace and upper case, rejects bad input', () => {
    expect(inspectHeader(` ${HEADER_PRESETS[0]!.hex.toUpperCase()} `).ok).toBe(true);
    expect(inspectHeader('xyz').ok).toBe(false);
    expect(inspectHeader('00').ok).toBe(false);
  });
});
