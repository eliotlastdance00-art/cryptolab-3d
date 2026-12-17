import type { Language, Message, MessageParams } from '@application/index';
import { formatMessage, localeFormats } from './format';
import { MESSAGES, type MessageKey } from './messages';

export interface Translator {
  readonly language: Language;
  /** A known key, checked at compile time. */
  readonly t: (key: MessageKey, params?: MessageParams) => string;
  /** A key built at run time (a use-case Message, a trace label); unknown keys show as-is. */
  readonly translate: (message: Message) => string;
  /** A number in the language's format (grouping, decimal mark). */
  readonly formatNumber: (n: number | bigint) => string;
  /** A measured number with a fixed count of decimals, so it does not jump while it changes. */
  readonly formatDecimal: (n: number, digits: number) => string;
}

function createTranslator(language: Language): Translator {
  const messages: Readonly<Record<string, string>> = MESSAGES[language];
  const render = (key: string, params?: MessageParams) => {
    const template = messages[key];
    return template === undefined ? key : formatMessage(language, template, params);
  };
  const { number } = localeFormats(language);
  const decimalMark = number.format(1.5).replace(/\d/g, '');
  return {
    language,
    t: render,
    translate: (m) => render(m.key, m.params),
    formatNumber: (n) => number.format(n),
    formatDecimal: (n, digits) => n.toFixed(digits).replace('.', decimalMark),
  };
}

const cache = new Map<Language, Translator>();

/** One stable translator per language, so consumers can depend on it in effects and memos. */
export function translatorFor(language: Language): Translator {
  let tr = cache.get(language);
  if (!tr) {
    tr = createTranslator(language);
    cache.set(language, tr);
  }
  return tr;
}
