import type { Step } from '@application/index';
import { translatorFor } from '../i18n';
import { formatSha256Value, stepLabel as label } from './stepLabels';

const stepLabel = (s: Step | undefined) => label(translatorFor('tk').translate, s);

const step = (labelKey: string, state: Step['state']): Step => ({
  id: labelKey,
  labelKey,
  state,
  highlight: [],
});

describe('stepLabel', () => {
  it('describes SHA-256 steps', () => {
    expect(stepLabel(step('sha256.init', { block: 0 }))).toBe('Blok 0: başlangyç ýagdaý a…h');
    expect(stepLabel(step('sha256.round', { t: 0, W: 0x61626380, K: 0x428a2f98 }))).toBe(
      'Raund 1 / 64: W[0] = 61626380, K[0] = 428a2f98',
    );
    expect(stepLabel(step('sha256.feedForward', { block: 1 }))).toMatch(/^Blok 1: .*feed-forward/);
    expect(stepLabel(step('sha256.digest', { digest: 'ab' }))).toBe('Netije: ab');
  });

  it('describes double-and-add steps, including 𝒪', () => {
    expect(stepLabel(step('ec.start', {}))).toMatch(/𝒪/);
    expect(stepLabel(step('ec.double', { bit: 0, scalar: 2n, x: 6n, y: 3n }))).toBe(
      'bit 0: iki esse → 2·G = (6, 3)',
    );
    expect(stepLabel(step('ec.add', { bit: 1, scalar: 5n, point: 'infinity' }))).toBe(
      'bit 1: +G → 5·G = 𝒪',
    );
  });

  it('formats SHA-256 words as hex and counters as decimal', () => {
    expect(formatSha256Value('a', 0xabc)).toBe('00000abc');
    expect(formatSha256Value('t', 12)).toBe('12');
    expect(formatSha256Value('digest', 'ff')).toBe('ff');
  });

  it('speaks English when asked', () => {
    expect(label(translatorFor('en').translate, step('sha256.digest', { digest: 'ab' }))).toBe(
      'Result: ab',
    );
  });

  it('falls back to the key, and to nothing without a step', () => {
    expect(stepLabel(step('unknown.key', {}))).toBe('unknown.key');
    expect(stepLabel(undefined)).toBe('');
  });
});
