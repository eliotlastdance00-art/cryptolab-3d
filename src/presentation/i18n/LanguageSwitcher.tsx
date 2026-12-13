import { LANGUAGES, type Language } from '@application/index';
import { useI18n } from './I18nProvider';

/**
 * Each language is named in itself, so a learner can always find their own.
 * The accessible name starts with the visible code (WCAG 2.5.3, label in name).
 */
const NAMES: Readonly<Record<Language, { short: string; full: string }>> = {
  tk: { short: 'TK', full: 'Türkmençe' },
  en: { short: 'EN', full: 'English' },
};

export function LanguageSwitcher() {
  const { language, setLanguage, t } = useI18n();
  return (
    <div className="lang-switch" role="group" aria-label={t('language.label')}>
      {LANGUAGES.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-label={`${NAMES[l].short} ${NAMES[l].full}`}
          title={NAMES[l].full}
          aria-pressed={l === language}
          onClick={() => setLanguage(l)}
        >
          {NAMES[l].short}
        </button>
      ))}
    </div>
  );
}
