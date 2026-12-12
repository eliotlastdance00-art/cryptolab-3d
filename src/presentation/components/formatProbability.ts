const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const toSuperscript = (n: number) =>
  String(n)
    .replace('-', '⁻')
    .replace(/\d/g, (d) => SUPERSCRIPT[Number(d)] ?? d);

/** 0.236 → "23.6%", 0.000243 → "2.43·10⁻⁴", 0 → "0". */
export function formatProbability(p: number): string {
  if (p === 0) return '0';
  if (p >= 0.001) return `${Number((p * 100).toPrecision(3))}%`;
  const exp = Math.floor(Math.log10(p));
  const mantissa = p / 10 ** exp;
  return `${mantissa.toFixed(2)}·10${toSuperscript(exp)}`;
}
