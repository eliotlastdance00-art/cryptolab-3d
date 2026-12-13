import { isLanguage, type Language, type PreferencesRepository } from '@application/index';

const LANGUAGE_KEY = 'cryptolab3d:lang:v1';

/** Adapter: keeps interface preferences in the browser. Storage failures are ignored. */
export class LocalStoragePreferencesRepository implements PreferencesRepository {
  constructor(private readonly storage: Storage = globalThis.localStorage) {}

  loadLanguage(): Language | undefined {
    try {
      const raw = this.storage.getItem(LANGUAGE_KEY);
      return isLanguage(raw) ? raw : undefined;
    } catch {
      return undefined; // storage blocked (private mode, sandboxed frame)
    }
  }

  saveLanguage(language: Language): void {
    try {
      this.storage.setItem(LANGUAGE_KEY, language);
    } catch {
      // A preference that cannot be stored just lasts for this visit.
    }
  }
}
