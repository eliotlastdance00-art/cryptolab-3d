import type { LabId, ProgressRepository } from '@application/index';
import { LABS } from '@application/index';

const KEY = 'cryptolab3d:progress:v1';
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
}
