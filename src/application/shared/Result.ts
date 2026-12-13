import type { Message } from './Message';

/**
 * Outcome of a use case: either a value or a user-facing error. New use cases
 * report a Message (translated by the presentation layer); a plain string is
 * the older, Turkmen-only form still used by some labs (#46 migrates them).
 */
export type Result<T, E = string> =
  { readonly ok: true; readonly value: T } | { readonly ok: false; readonly error: E };

export type MessageResult<T> = Result<T, Message>;

export const ok = <T>(value: T): Result<T, never> => ({ ok: true, value });
export const fail = <T = never, E = string>(error: E): Result<T, E> => ({ ok: false, error });
