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
