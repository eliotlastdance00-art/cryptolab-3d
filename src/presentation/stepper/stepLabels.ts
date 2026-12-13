import type { MessageParams, Step, StepValue } from '@application/index';
import type { Translator } from '../i18n';

const value = (step: Step, key: string) => String(step.state[key] ?? '');

/** A 32-bit word as 8 hex digits; other values unchanged. */
export const hex32 = (_name: string, v: StepValue): string =>
  typeof v === 'number' ? (v >>> 0).toString(16).padStart(8, '0') : String(v);

/** SHA-256 registers and words are hex; counters (block, t) stay decimal. */
export const formatSha256Value = (name: string, v: StepValue): string =>
  name === 'block' || name === 't' ? String(v) : hex32(name, v);

const point = (step: Step) =>
  step.state.point === 'infinity' ? '𝒪' : `(${value(step, 'x')}, ${value(step, 'y')})`;

/**
 * Values each trace label needs. Domain traces stay language-free: the words
 * live in the locale files under `step.<labelKey>`.
 */
const PARAMS: Record<string, (step: Step) => MessageParams> = {
  'sha256.init': (s) => ({ block: value(s, 'block') }),
  'sha256.round': (s) => {
    const t = Number(s.state.t);
    return {
      round: t + 1,
      t,
      W: hex32('W', s.state.W ?? 0),
      K: hex32('K', s.state.K ?? 0),
    };
  },
  'sha256.feedForward': (s) => ({ block: value(s, 'block') }),
  'sha256.digest': (s) => ({ digest: value(s, 'digest') }),
  'ec.start': () => ({}),
  'ec.double': (s) => ({ bit: value(s, 'bit'), scalar: value(s, 'scalar'), point: point(s) }),
  'ec.add': (s) => ({ scalar: value(s, 'scalar'), point: point(s) }),
};

/** Words for a trace step in the current language; an unknown key shows as itself. */
export function stepLabel(translate: Translator['translate'], step: Step | undefined): string {
  if (!step) return '';
  const params = PARAMS[step.labelKey];
  return params ? translate({ key: `step.${step.labelKey}`, params: params(step) }) : step.labelKey;
}
