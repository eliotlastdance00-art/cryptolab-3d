const SAT = 100_000_000n;

/**
 * Satoshi as BTC, exact to the last satoshi (no floating point): whole coins
 * grouped in the language's style, then up to 8 decimals, trailing zeros cut.
 */
export function formatBtc(sat: bigint, formatNumber: (n: number) => string): string {
  const sign = sat < 0n ? '-' : '';
  const abs = sat < 0n ? -sat : sat;
  const whole = formatNumber(Number(abs / SAT));
  const fraction = (abs % SAT).toString().padStart(8, '0').replace(/0+$/, '');
  if (!fraction) return `${sign}${whole}`;
  const decimal = formatNumber(1.5).replace(/\d/g, '') || '.';
  return `${sign}${whole}${decimal}${fraction}`;
}
