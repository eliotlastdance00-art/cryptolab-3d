import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Test-vector fixtures live in tests/fixtures/*.json, each shaped
 * `{ source, verified, vectors }`. A row may override `verified`.
 *  - spec: copied from an official specification (BIP, EIP, RFC, chain data)
 *  - computed: produced by our tooling, cross-checked but not normative
 *  - superseded: kept for history (e.g. BIP173 v1+ addresses, replaced by BIP350)
 * Only `spec` rows ("gold") back hard assertions against the specification.
 */
export const VERIFICATION = ['spec', 'computed', 'superseded'] as const;
export type Verification = (typeof VERIFICATION)[number];

export interface Fixture<V> {
  readonly name: string;
  readonly source: string;
  readonly verified: Verification;
  readonly note?: string;
  readonly vectors: readonly (V & { readonly verified?: Verification })[];
}

export const FIXTURE_DIR = join(__dirname, '..', 'fixtures');

export const fixtureNames = (): string[] =>
  readdirSync(FIXTURE_DIR)
    .filter((f) => f.endsWith('.json'))
    .map((f) => f.slice(0, -'.json'.length))
    .sort();

export function loadFixture<V>(name: string): Fixture<V> {
  const raw: unknown = JSON.parse(readFileSync(join(FIXTURE_DIR, `${name}.json`), 'utf8'));
  return { name, ...assertFixtureShape(raw, name) } as Fixture<V>;
}

/** Rows whose effective verification is `spec`. */
export function gold<V>(fixture: Fixture<V>): Fixture<V>['vectors'] {
  return fixture.vectors.filter((v) => (v.verified ?? fixture.verified) === 'spec');
}

/** Rows that are not normative: checked for consistency only. */
export function nonGold<V>(fixture: Fixture<V>): Fixture<V>['vectors'] {
  return fixture.vectors.filter((v) => (v.verified ?? fixture.verified) !== 'spec');
}

const isVerification = (v: unknown): v is Verification => VERIFICATION.includes(v as Verification);

function assertFixtureShape(raw: unknown, name: string): Omit<Fixture<unknown>, 'name'> {
  const f = raw as Record<string, unknown>;
  if (typeof f.source !== 'string' || !f.source) throw new Error(`${name}: missing source`);
  if (!isVerification(f.verified)) throw new Error(`${name}: bad verified "${String(f.verified)}"`);
  if (!Array.isArray(f.vectors) || f.vectors.length === 0) throw new Error(`${name}: no vectors`);
  for (const v of f.vectors as Record<string, unknown>[]) {
    if (v.verified !== undefined && !isVerification(v.verified))
      throw new Error(`${name}: bad row verified "${String(v.verified)}"`);
  }
  return f as unknown as Omit<Fixture<unknown>, 'name'>;
}

export const hex = (s: string): Uint8Array =>
  Uint8Array.from(s.match(/../g) ?? [], (b) => parseInt(b, 16));
export const toHex = (b: Uint8Array): string =>
  Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
