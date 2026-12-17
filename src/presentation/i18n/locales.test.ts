import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import {
  describeStatus,
  ELLIPTIC_CHALLENGE,
  HASHING_CHALLENGE,
  LABS,
  LANGUAGES,
  message,
  type Checkpoint,
  type Message,
} from '@application/index';
import { messageArguments } from './format';
import { MESSAGES } from './messages';
import { translatorFor } from './translator';

/**
 * Locale fitness test: CI fails on a key missing from either locale, a
 * placeholder that differs between them, a syntax error, or a key used in the
 * code that no locale defines. Compile-time types cover `t('literal')`; this
 * covers keys built at run time.
 */
const [source, ...others] = LANGUAGES.map((l) => [l, MESSAGES[l]] as const);
const SRC = join(__dirname, '..', '..');

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(p) ? [p] : [];
  });
}

/** Tokens that must read the same in every language: hex, acronyms, standards. */
const technical = (text: string) =>
  [...text.matchAll(/\b(?:0x[0-9a-fA-F]+|[A-Z]{2,}(?:-\d+)?)\b|𝒪|·G/g)].map((m) => m[0]).sort();

/** Every message a checkpoint can show, with the values it computes. */
const messagesOf = (cp: Checkpoint): readonly Message[] => [
  cp.prompt,
  cp.explain(cp.truth() as never),
  ...(cp.kind === 'choice' ? cp.choices.map((c) => c.label) : []),
];

describe('locales', () => {
  const [, tk] = source!;

  it.each(others)('%s has exactly the keys of tk', (_lang, messages) => {
    expect(Object.keys(messages).sort()).toEqual(Object.keys(tk).sort());
  });

  it.each(LANGUAGES)('%s has no empty message and every message parses', (lang) => {
    for (const [key, text] of Object.entries(MESSAGES[lang])) {
      expect(text.trim(), key).not.toBe('');
      expect(() => messageArguments(text), key).not.toThrow();
    }
  });

  it.each(others)('%s uses the same placeholders and technical tokens as tk', (_lang, messages) => {
    for (const [key, text] of Object.entries(tk)) {
      const other = messages[key as keyof typeof tk];
      expect([...messageArguments(other)].sort(), key).toEqual([...messageArguments(text)].sort());
      expect(technical(other), key).toEqual(technical(text));
    }
  });

  it('covers the words of every lab in the catalog', () => {
    for (const lab of LABS)
      for (const key of [
        `lab.${lab.id}.title`,
        `lab.${lab.id}.topic`,
        `lab.${lab.id}.summary`,
        `lab.status.${lab.status}`,
        `section.${lab.section}.title`,
      ])
        expect(tk, key).toHaveProperty([key]);
  });

  it('gives every question and challenge its words and exactly the values they need', () => {
    const messages = [
      ...LABS.flatMap((lab) => lab.checkpoints.flatMap(messagesOf)),
      HASHING_CHALLENGE.goal,
      ELLIPTIC_CHALLENGE.goal,
    ];
    for (const { key, params } of messages) {
      expect(tk, key).toHaveProperty([key]);
      const needed = messageArguments(tk[key as keyof typeof tk]);
      expect(Object.keys(params ?? {}).sort(), key).toEqual([...needed].sort());
    }
  });

  it('never lets a checked claim read like a proved one', () => {
    const source = { label: 's', url: 'https://example.org' };
    for (const lang of LANGUAGES) {
      const { translate } = translatorFor(lang);
      const checked = translate(describeStatus({ kind: 'checked', from: 0n, upTo: 39n }));
      const proved = translate(
        describeStatus({ kind: 'proved', proof: message('claim.status.proved'), source }),
      );
      expect(checked).toContain('39');
      expect(checked).toMatch(/Bu subut däl|not a proof/);
      expect(checked).not.toContain(proved);
    }
  });

  it('defines every message key the use cases emit', () => {
    const used = files(SRC)
      .filter((f) => !/\.test\.tsx?$/.test(f))
      .flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/\bmessage\(\s*'([^']+)'/g)])
      .map((m) => m[1] ?? '');
    expect(used.length).toBeGreaterThan(0);
    for (const key of used) expect(tk, key).toHaveProperty([key]);
  });
});
