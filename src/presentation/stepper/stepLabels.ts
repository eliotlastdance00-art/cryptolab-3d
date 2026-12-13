import type { Step, StepValue } from '@application/index';

/**
 * Words for each step label key (Turkmen). The i18n work (#46) swaps this
 * table per language; domain traces stay language-free.
 */
const value = (step: Step, key: string) => String(step.state[key] ?? '');

/** A 32-bit word as 8 hex digits; other values unchanged. */
export const hex32 = (_name: string, v: StepValue): string =>
  typeof v === 'number' ? (v >>> 0).toString(16).padStart(8, '0') : String(v);

/** SHA-256 registers and words are hex; counters (block, t) stay decimal. */
export const formatSha256Value = (name: string, v: StepValue): string =>
  name === 'block' || name === 't' ? String(v) : hex32(name, v);

const point = (step: Step) =>
  step.state.point === 'infinity' ? '𝒪' : `(${value(step, 'x')}, ${value(step, 'y')})`;

const LABELS: Record<string, (step: Step) => string> = {
  'sha256.init': (s) => `Blok ${value(s, 'block')}: başlangyç ýagdaý a…h`,
  'sha256.round': (s) => {
    const t = Number(s.state.t);
    const word = (k: string) => hex32(k, s.state[k] ?? 0);
    return `Raund ${t + 1} / 64: W[${t}] = ${word('W')}, K[${t}] = ${word('K')}`;
  },
  'sha256.feedForward': (s) =>
    `Blok ${value(s, 'block')}: başlangyç ýagdaý täzeden goşulýar (feed-forward)`,
  'sha256.digest': (s) => `Netije: ${value(s, 'digest')}`,
  'ec.start': () => 'Başlangyç: jemleýji = 𝒪 (0·G)',
  'ec.double': (s) => `bit ${value(s, 'bit')}: iki esse → ${value(s, 'scalar')}·G = ${point(s)}`,
  'ec.add': (s) => `bit 1: +G → ${value(s, 'scalar')}·G = ${point(s)}`,
};

export function stepLabel(step: Step | undefined): string {
  if (!step) return '';
  return LABELS[step.labelKey]?.(step) ?? step.labelKey;
}
