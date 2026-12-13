import type { Language, PreferencesRepository } from '@application/index';

/** In-memory PreferencesRepository for tests in every layer. */
export class MemoryPreferencesRepository implements PreferencesRepository {
  constructor(public language?: Language) {}
  loadLanguage(): Language | undefined {
    return this.language;
  }
  saveLanguage(language: Language): void {
    this.language = language;
  }
}
