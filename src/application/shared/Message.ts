/**
 * A user-facing message as a translation key plus values, never as words:
 * use cases stay language-free and the presentation layer renders the text.
 * Values are passed through as-is (hex, identifiers) unless the message
 * itself asks for a number format.
 */
export type MessageParams = Readonly<Record<string, string | number | bigint>>;

export interface Message {
  readonly key: string;
  readonly params?: MessageParams;
}

export const message = (key: string, params?: MessageParams): Message =>
  params ? { key, params } : { key };
