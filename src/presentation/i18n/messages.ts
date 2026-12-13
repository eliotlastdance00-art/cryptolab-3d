import type { Language } from '@application/index';
import en from './locales/en.json';
import tk from './locales/tk.json';

/** Turkmen is the source locale: its keys define what every other locale must provide. */
export type MessageKey = keyof typeof tk;
export type Messages = Readonly<Record<MessageKey, string>>;

/**
 * Both locales ship in the main bundle: they are small text, and a lazy load
 * would flash the wrong language on a shared English link (see ADR 0004).
 * A key missing from `en` is a type error here.
 */
export const MESSAGES: Readonly<Record<Language, Messages>> = { tk, en };
