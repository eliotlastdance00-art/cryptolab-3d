/**
 * A trace is the list of intermediate states an algorithm passes through.
 * Domain algorithms emit it; the step-through engine plays it back.
 * Everything here is plain data, so a trace can be tested, compared and
 * serialised (for shareable URLs) without any UI.
 */
export type StepValue = number | string | bigint;

/** Half-open range [start, end) into the algorithm's input (bytes, or bits for a scalar). */
export interface IndexRange {
  readonly start: number;
  readonly end: number;
}

export interface Step {
  /** Stable, unique within its trace (e.g. "b0.r17"). */
  readonly id: string;
  /** Message key: the UI turns key + state into words, in any language. */
  readonly labelKey: string;
  /** Registers/variables after this step. */
  readonly state: Readonly<Record<string, StepValue>>;
  /** Parts of the input this step reads. */
  readonly highlight: readonly IndexRange[];
}

export interface Traced<R> {
  readonly result: R;
  readonly trace: readonly Step[];
}

export const indexRange = (start: number, length: number): IndexRange => ({
  start,
  end: start + length,
});

const BIGINT_TAG = '$bigint';

/** JSON with bigint support: `{ "$bigint": "123" }`. */
export function serializeTrace(trace: readonly Step[]): string {
  return JSON.stringify(trace, (_key, value: unknown) =>
    typeof value === 'bigint' ? { [BIGINT_TAG]: value.toString() } : value,
  );
}

export function parseTrace(json: string): Step[] {
  return JSON.parse(json, (_key, value: unknown) => {
    if (value && typeof value === 'object' && BIGINT_TAG in value) {
      return BigInt((value as Record<string, string>)[BIGINT_TAG] ?? '0');
    }
    return value;
  }) as Step[];
}
