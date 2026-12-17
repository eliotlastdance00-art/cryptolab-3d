import { formatMessage, messageArguments } from './format';

describe('formatMessage', () => {
  it('passes plain text and values through untouched', () => {
    expect(formatMessage('tk', 'Salam')).toBe('Salam');
    expect(formatMessage('en', 'Hash: {h}', { h: '00ab' })).toBe('Hash: 00ab');
    // A plain argument never re-formats a number: years, nonces and ids stay as written.
    expect(formatMessage('tk', 'Ýyl {y}', { y: 2009 })).toBe('Ýyl 2009');
  });

  it('formats {n, number} per locale', () => {
    const tk = formatMessage('tk', '{n, number}', { n: 1234567.5 });
    const en = formatMessage('en', '{n, number}', { n: 1234567.5 });
    expect(tk).toBe(new Intl.NumberFormat('tk').format(1234567.5));
    expect(en).toBe('1,234,567.5');
    expect(tk).not.toBe(en);
  });

  it('keeps every digit of a bigint beyond 2⁵³', () => {
    const n = 2n ** 53n + 1n;
    expect(formatMessage('en', '{n, number}', { n })).toBe('9,007,199,254,740,993');
    expect(formatMessage('en', '{n}', { n })).toBe('9007199254740993');
  });

  it('uses CLDR Turkmen separators when the runtime has no tk number data (Chromium)', async () => {
    vi.resetModules();
    const real = Intl.NumberFormat;
    // Simulate a browser without tk data: it resolves tk to en-US.
    const spy = vi.spyOn(Intl, 'NumberFormat').mockImplementation(function (
      locale?: Intl.LocalesArgument,
    ) {
      return new real(locale === 'tk' ? 'en-US' : locale);
    } as unknown as typeof Intl.NumberFormat);
    try {
      const fresh = await import('./format');
      expect(fresh.formatMessage('tk', '{n, number}', { n: 1234567.5 })).toBe(
        '1\u00a0234\u00a0567,5',
      );
      expect(fresh.formatMessage('tk', '{n, number}', { n: 9007199254740993n })).toBe(
        '9\u00a0007\u00a0199\u00a0254\u00a0740\u00a0993',
      );
      expect(fresh.formatMessage('en', '{n, number}', { n: 1234567.5 })).toBe('1,234,567.5');
    } finally {
      spy.mockRestore();
    }
  });

  it('picks plural branches, exact matches first, and fills #', () => {
    const tpl = '{n, plural, =0 {none} one {# step} other {# steps}}';
    expect(formatMessage('en', tpl, { n: 0 })).toBe('none');
    expect(formatMessage('en', tpl, { n: 1 })).toBe('1 step');
    expect(formatMessage('en', tpl, { n: 1500 })).toBe('1,500 steps');
  });

  it('allows arguments inside plural branches', () => {
    const tpl = '{n, plural, one {# blok {name}} other {# blok {name}}}';
    expect(formatMessage('tk', tpl, { n: 1, name: 'A' })).toBe('1 blok A');
  });

  it('leaves a missing value visible', () => {
    expect(formatMessage('en', 'Hi {who}')).toBe('Hi {who}');
  });

  it('rejects broken syntax', () => {
    expect(() => formatMessage('en', 'Hi {who')).toThrow(/syntax/);
    expect(() => formatMessage('en', 'Hi }')).toThrow(/syntax/);
    expect(() => formatMessage('en', '{n, date}')).toThrow(/unsupported/);
    expect(() => formatMessage('en', '{n, plural, one {x}}')).toThrow(/other/);
  });
});

describe('messageArguments', () => {
  it('collects names, including those nested in plural branches', () => {
    expect([...messageArguments('{a} {n, plural, one {{b}} other {#}}')].sort()).toEqual([
      'a',
      'b',
      'n',
    ]);
  });
});
