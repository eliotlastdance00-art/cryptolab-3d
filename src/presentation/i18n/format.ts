import type { MessageParams } from '@application/index';

/**
 * A small subset of ICU MessageFormat, enough for this app:
 *   {name}                         the value as-is (hex, identifiers stay untouched)
 *   {name, number}                 a number in the locale's format
 *   {name, plural, =0 {…} one {…} other {…}}
 *                                  plural branch by Intl.PluralRules; `#` = the number
 * Apostrophe quoting and select/date are not supported; a syntax error throws,
 * and the locale tests parse every message, so it cannot reach the browser.
 */
type Node =
  | string
  | { readonly kind: 'arg'; readonly name: string }
  | { readonly kind: 'number'; readonly name: string }
  | { readonly kind: 'pound' }
  | {
      readonly kind: 'plural';
      readonly name: string;
      readonly options: Readonly<Record<string, readonly Node[]>>;
    };

class Parser {
  private i = 0;
  constructor(private readonly src: string) {}

  parse(): readonly Node[] {
    const nodes = this.nodes(false);
    if (this.i < this.src.length) this.fail('unexpected "}"');
    return nodes;
  }

  private nodes(inPlural: boolean): Node[] {
    const out: Node[] = [];
    let text = '';
    const flush = () => {
      if (text) out.push(text);
      text = '';
    };
    while (this.i < this.src.length) {
      const c = this.src[this.i];
      if (c === '}') break;
      if (c === '{') {
        flush();
        out.push(this.argument());
      } else if (c === '#' && inPlural) {
        flush();
        out.push({ kind: 'pound' });
        this.i++;
      } else {
        text += c;
        this.i++;
      }
    }
    flush();
    return out;
  }

  private argument(): Node {
    this.i++; // {
    const name = this.word();
    if (!name) this.fail('missing argument name');
    if (this.eat('}')) return { kind: 'arg', name };
    this.expect(',');
    const type = this.word();
    if (type === 'number') {
      this.expect('}');
      return { kind: 'number', name };
    }
    if (type !== 'plural') this.fail(`unsupported type "${type}"`);
    this.expect(',');
    const options: Record<string, readonly Node[]> = {};
    while (!this.eat('}')) {
      const selector = this.word();
      if (!selector) this.fail('missing plural selector');
      this.expect('{');
      options[selector] = this.nodes(true);
      this.expect('}');
    }
    if (!options.other) this.fail('plural needs an "other" branch');
    return { kind: 'plural', name, options };
  }

  private skipSpace() {
    while (/\s/.test(this.src[this.i] ?? '')) this.i++;
  }

  private word(): string {
    this.skipSpace();
    const start = this.i;
    while (this.i < this.src.length && !/[\s,{}]/.test(this.src[this.i] ?? '')) this.i++;
    const w = this.src.slice(start, this.i);
    this.skipSpace();
    return w;
  }

  private eat(c: string): boolean {
    this.skipSpace();
    if (this.src[this.i] !== c) return false;
    this.i++;
    return true;
  }

  private expect(c: string) {
    if (!this.eat(c)) this.fail(`expected "${c}"`);
  }

  private fail(why: string): never {
    throw new Error(`Message syntax: ${why} at ${this.i} in "${this.src}"`);
  }
}

const parsed = new Map<string, readonly Node[]>();
function parse(template: string): readonly Node[] {
  let nodes = parsed.get(template);
  if (!nodes) {
    nodes = new Parser(template).parse();
    parsed.set(template, nodes);
  }
  return nodes;
}

/** Throws on a syntax error; returns the argument names a message uses. */
export function messageArguments(template: string): ReadonlySet<string> {
  const names = new Set<string>();
  const walk = (nodes: readonly Node[]) => {
    for (const n of nodes) {
      if (typeof n === 'string' || n.kind === 'pound') continue;
      names.add(n.name);
      if (n.kind === 'plural') Object.values(n.options).forEach(walk);
    }
  };
  walk(parse(template));
  return names;
}

interface NumberFormatter {
  format(n: number | bigint): string;
}

interface LocaleFormats {
  readonly number: NumberFormatter;
  readonly plural: Intl.PluralRules;
}

/**
 * Separators from CLDR for locales a browser may ship without (Chromium has no
 * `tk` number data and silently falls back to en-US; Node's full ICU has it).
 */
const FALLBACK_SEPARATORS: Readonly<Record<string, { group: string; decimal: string }>> = {
  tk: { group: '\u00a0', decimal: ',' },
};

const baseLanguage = (locale: string) => locale.toLowerCase().split('-')[0] ?? '';

function numberFormatter(locale: string): NumberFormatter {
  const native = new Intl.NumberFormat(locale);
  const separators = FALLBACK_SEPARATORS[baseLanguage(locale)];
  if (!separators || baseLanguage(native.resolvedOptions().locale) === baseLanguage(locale))
    return native;
  const en = new Intl.NumberFormat('en-US');
  return {
    format: (n) =>
      en
        .formatToParts(n)
        .map((p) =>
          p.type === 'group'
            ? separators.group
            : p.type === 'decimal'
              ? separators.decimal
              : p.value,
        )
        .join(''),
  };
}

const formats = new Map<string, LocaleFormats>();
export function localeFormats(locale: string): LocaleFormats {
  let f = formats.get(locale);
  if (!f) {
    f = { number: numberFormatter(locale), plural: new Intl.PluralRules(locale) };
    formats.set(locale, f);
  }
  return f;
}

/** Renders a template; a missing value is left visible as {name} so it is easy to spot. */
export function formatMessage(locale: string, template: string, params: MessageParams = {}) {
  const { number, plural } = localeFormats(locale);
  const render = (nodes: readonly Node[], count?: number): string =>
    nodes
      .map((n) => {
        if (typeof n === 'string') return n;
        if (n.kind === 'pound') return count === undefined ? '#' : number.format(count);
        const value = params[n.name];
        if (value === undefined) return `{${n.name}}`;
        if (n.kind === 'arg') return String(value);
        // A bigint stays exact: Number() would round past 2⁵³.
        if (n.kind === 'number')
          return number.format(typeof value === 'bigint' ? value : Number(value));
        const num = Number(value);
        const branch = n.options[`=${num}`] ?? n.options[plural.select(num)] ?? n.options.other;
        return render(branch ?? [], num);
      })
      .join('');
  return render(parse(template));
}
