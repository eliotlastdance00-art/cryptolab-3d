import type { Language } from '../shared/Language';

/** Port: where the learner's interface preferences are kept. Implemented in infrastructure. */
export interface PreferencesRepository {
  loadLanguage(): Language | undefined;
  saveLanguage(language: Language): void;
}
