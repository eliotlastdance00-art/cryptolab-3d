/**
 * Parameter specs for shareable lab state. A spec both documents a parameter
 * and validates untrusted input from a URL.
 */
export type ShareValue = number | string | boolean | readonly string[];

export type ParamSpec =
  | { readonly kind: 'int'; readonly min: number; readonly max: number }
  | { readonly kind: 'number'; readonly min: number; readonly max: number }
  | { readonly kind: 'text'; readonly maxLength: number }
  | { readonly kind: 'oneOf'; readonly values: readonly string[] }
  | { readonly kind: 'bool' }
  | { readonly kind: 'list'; readonly maxItems: number; readonly maxLength: number };

export type ShareSchema = Readonly<Record<string, ParamSpec>>;

export const int = (min: number, max: number): ParamSpec => ({ kind: 'int', min, max });
/** A 31-bit seed: replays the same random run. */
export const SEED = int(0, 2 ** 31 - 1);
export const num = (min: number, max: number): ParamSpec => ({ kind: 'number', min, max });
export const text = (maxLength: number): ParamSpec => ({ kind: 'text', maxLength });
export const oneOf = (...values: string[]): ParamSpec => ({ kind: 'oneOf', values });
export const bool: ParamSpec = { kind: 'bool' };
export const list = (maxItems: number, maxLength: number): ParamSpec => ({
  kind: 'list',
  maxItems,
  maxLength,
});

/** True when `value` is acceptable for `spec`. */
export function conforms(spec: ParamSpec, value: unknown): value is ShareValue {
  switch (spec.kind) {
    case 'int':
      return (
        Number.isInteger(value) && (value as number) >= spec.min && (value as number) <= spec.max
      );
    case 'number':
      return (
        typeof value === 'number' &&
        Number.isFinite(value) &&
        value >= spec.min &&
        value <= spec.max
      );
    case 'text':
      return typeof value === 'string' && value.length <= spec.maxLength;
    case 'oneOf':
      return typeof value === 'string' && spec.values.includes(value);
    case 'bool':
      return typeof value === 'boolean';
    case 'list':
      return (
        Array.isArray(value) &&
        value.length <= spec.maxItems &&
        value.every((v) => typeof v === 'string' && v.length <= spec.maxLength)
      );
  }
}
