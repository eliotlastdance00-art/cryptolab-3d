import type { LabId } from '../labs/Lab';
import { isLanguage, type Language } from '../shared/Language';
import { message } from '../shared/Message';
import { fail, ok, type MessageResult } from '../shared/Result';
import { conforms, type ShareValue } from './schema';
import { SHARE_SCHEMAS } from './schemas';

/**
 * Shareable lab state, carried in the URL as `#/lab/<id>?s=<base64url(JSON)>`.
 * The JSON is versioned so future formats can be migrated or refused cleanly.
 */
export const SHARE_VERSION = 1;
export const SHARE_PARAM = 's';
/** Upper bound on the encoded length: keeps links pasteable and parsing cheap. */
export const MAX_SHARE_LENGTH = 4000;

export type Level = 'beginner' | 'expert';

export interface SharedState {
  readonly lab: LabId;
  readonly params: Readonly<Record<string, ShareValue>>;
  /** Position in a step-through trace, if the lab has one. */
  readonly step?: number;
  readonly lang?: Language;
  readonly level?: Level;
}

export interface DecodedShare {
  readonly state: SharedState;
  /** Parameters that were dropped (invalid or unknown); the lab uses its defaults. */
  readonly ignored: readonly string[];
}

const toBase64Url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

function fromBase64Url(text: string): Uint8Array {
  const b64 = text.replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}

export function encodeShareState(state: SharedState): string {
  const { lab, params, step, lang, level } = state;
  const payload = { v: SHARE_VERSION, lab, params, step, lang, level };
  return toBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
}

const isRecord = (x: unknown): x is Record<string, unknown> =>
  typeof x === 'object' && x !== null && !Array.isArray(x);

/** Use case: validate a shared link for `lab`. Bad parameters are dropped, not trusted. */
export function decodeShareState(lab: LabId, encoded: string): MessageResult<DecodedShare> {
  if (encoded.length > MAX_SHARE_LENGTH) return fail(message('share.error.tooLong'));
  let raw: unknown;
  try {
    raw = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(fromBase64Url(encoded)));
  } catch {
    return fail(message('share.error.unreadable'));
  }
  if (!isRecord(raw)) return fail(message('share.error.invalid'));
  if (raw.v !== SHARE_VERSION) return fail(message('share.error.version'));
  if (raw.lab !== lab) return fail(message('share.error.otherLab'));

  const schema = SHARE_SCHEMAS[lab];
  const params: Record<string, ShareValue> = {};
  const ignored: string[] = [];
  for (const [name, value] of Object.entries(isRecord(raw.params) ? raw.params : {})) {
    const spec = schema[name];
    if (spec && conforms(spec, value)) params[name] = value;
    else ignored.push(name);
  }

  const step =
    Number.isInteger(raw.step) && (raw.step as number) >= 0 ? (raw.step as number) : undefined;
  const lang = isLanguage(raw.lang) ? raw.lang : undefined;
  const level = raw.level === 'beginner' || raw.level === 'expert' ? raw.level : undefined;
  return ok({
    state: {
      lab,
      params,
      ...(step !== undefined && { step }),
      ...(lang && { lang }),
      ...(level && { level }),
    },
    ignored,
  });
}
