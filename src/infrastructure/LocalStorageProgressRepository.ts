import type { Attempt, LabId, ProgressRepository } from '@application/index';
import { LABS } from '@application/index';

const KEY = 'cryptolab3d:progress:v1';
const ATTEMPTS_KEY = 'cryptolab3d:attempts:v1';
const KNOWN = new Set<string>(LABS.map((l) => l.id));

/** Adapter: persists progress in the browser. Ignores corrupted or unknown entries. */
export class LocalStorageProgressRepository implements ProgressRepository {
  constructor(private readonly storage: Storage = globalThis.localStorage) {}

  loadCompleted(): ReadonlySet<LabId> {
    try {
      const raw: unknown = JSON.parse(this.storage.getItem(KEY) ?? '[]');
      if (!Array.isArray(raw)) return new Set();
      return new Set(raw.filter((x): x is LabId => typeof x === 'string' && KNOWN.has(x)));
    } catch {
      return new Set();
    }
  }

  saveCompleted(completed: ReadonlySet<LabId>): void {
    this.storage.setItem(KEY, JSON.stringify([...completed]));
  }

  loadAttempts(): ReadonlyMap<string, Attempt> {
    try {
      const raw: unknown = JSON.parse(this.storage.getItem(ATTEMPTS_KEY) ?? '{}');
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return new Map();
      return new Map(
        Object.entries(raw as Record<string, unknown>).filter(
          (e): e is [string, Attempt] => isKnownKey(e[0]) && isAttempt(e[1]),
        ),
      );
    } catch {
      return new Map();
    }
  }

  saveAttempt(key: string, attempt: Attempt): void {
    const all = Object.fromEntries(this.loadAttempts());
    this.storage.setItem(ATTEMPTS_KEY, JSON.stringify({ ...all, [key]: attempt }));
  }
}

const isKnownKey = (key: string) => KNOWN.has(key.split('/')[0] ?? '');

function isAttempt(value: unknown): value is Attempt {
  if (!value || typeof value !== 'object') return false;
  const { answer, correct } = value as Record<string, unknown>;
  const answerOk =
    answer === null ||
    typeof answer === 'boolean' ||
    typeof answer === 'string' ||
    (typeof answer === 'number' && Number.isFinite(answer));
  return answerOk && typeof correct === 'boolean';
}
