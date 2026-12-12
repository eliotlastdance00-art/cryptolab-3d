import { formatProbability } from './formatProbability';

describe('formatProbability', () => {
  it.each([
    [1, '100%'],
    [0.236, '23.6%'],
    [0.001, '0.1%'],
    [0.000243, '2.43·10⁻⁴'],
    [1.2e-12, '1.20·10⁻¹²'],
    [0, '0'],
  ])('%s → %s', (p, text) => {
    expect(formatProbability(p)).toBe(text);
  });
});
