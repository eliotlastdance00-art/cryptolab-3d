import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { DEFAULT_LANGUAGE, type Language, type PreferencesRepository } from '@application/index';
import { translatorFor, type Translator } from './translator';

export interface I18n extends Translator {
  readonly setLanguage: (language: Language) => void;
}

/** Without a provider (isolated component tests) the app speaks its default language. */
const I18nContext = createContext<I18n>({
  ...translatorFor(DEFAULT_LANGUAGE),
  setLanguage: () => undefined,
});

/**
 * Holds the interface language: the saved preference, else Turkmen. A shared
 * link may switch it (see LabPage). Keeps <html lang> in step for screen
 * readers, hyphenation and fonts.
 */
export function I18nProvider({
  preferences,
  children,
}: {
  preferences: PreferencesRepository;
  children: ReactNode;
}) {
  const [language, setState] = useState<Language>(
    () => preferences.loadLanguage() ?? DEFAULT_LANGUAGE,
  );

  const setLanguage = useCallback(
    (next: Language) => {
      preferences.saveLanguage(next);
      setState(next);
    },
    [preferences],
  );

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const value = useMemo(
    () => ({ ...translatorFor(language), setLanguage }),
    [language, setLanguage],
  );
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export const useI18n = (): I18n => useContext(I18nContext);
