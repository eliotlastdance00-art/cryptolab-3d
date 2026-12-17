import { translatorFor } from '../i18n/translator';
import { formatBtc } from './btc';

describe('formatBtc', () => {
  const en = translatorFor('en').formatNumber;

  it('shows whole coins, and every satoshi when there are some', () => {
    expect(formatBtc(5_000_000_000n, en)).toBe('50');
    expect(formatBtc(5_000_000_001n, en)).toBe('50.00000001');
    expect(formatBtc(1n, en)).toBe('0.00000001');
    expect(formatBtc(2_099_999_997_690_000n, en)).toBe('20,999,999.9769');
    expect(formatBtc(-312_500_000n, en)).toBe('-3.125');
  });

  it('uses the language’s separators', () => {
    const tk = translatorFor('tk').formatNumber;
    expect(formatBtc(2_099_999_997_690_000n, tk)).toBe('20 999 999,9769');
  });
});
