import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

/**
 * Architecture fitness test. Backs up the ESLint rule: fails CI if any file
 * imports from a layer it is not allowed to depend on.
 */
const SRC = join(__dirname, '..', '..', 'src');
const LAYERS = ['domain', 'application', 'infrastructure', 'presentation'] as const;
type Layer = (typeof LAYERS)[number];

const ALLOWED: Record<Layer, readonly Layer[]> = {
  domain: [],
  application: ['domain'],
  infrastructure: ['application', 'domain'],
  presentation: ['application', 'domain'],
};
const UI_LIBS = /^(react|react-dom|react-router-dom|three|@react-three\/.+)$/;

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(p) ? [p] : [];
  });
}

function importsOf(file: string): string[] {
  const src = readFileSync(file, 'utf8');
  return [...src.matchAll(/(?:import|export)[^'"]*?from\s+['"]([^'"]+)['"]/g)].map(
    (m) => m[1] ?? '',
  );
}

function layerOfSpecifier(spec: string, fromFile: string): Layer | undefined {
  const alias = /^@(domain|application|infrastructure|presentation)\//.exec(spec);
  if (alias) return alias[1] as Layer;
  if (!spec.startsWith('.')) return undefined;
  const target = relative(SRC, join(fromFile, '..', spec)).split(sep)[0];
  return LAYERS.find((l) => l === target);
}

describe.each(LAYERS.filter((l) => l !== 'presentation'))('%s layer', (layer) => {
  const layerFiles = files(join(SRC, layer)).filter((f) => !/\.test\.tsx?$/.test(f));

  it.each(layerFiles.map((f) => [relative(SRC, f), f]))(
    '%s respects the dependency rule',
    (_name, file) => {
      for (const spec of importsOf(file)) {
        const target = layerOfSpecifier(spec, file);
        if (target && target !== layer) expect(ALLOWED[layer]).toContain(target);
        expect(UI_LIBS.test(spec), `${spec} is a UI library`).toBe(false);
      }
    },
  );
});

describe('domain purity', () => {
  const domainFiles = files(join(SRC, 'domain')).filter((f) => !/\.test\.tsx?$/.test(f));

  it.each(domainFiles.map((f) => [relative(SRC, f), f]))(
    '%s imports nothing but relative domain modules',
    (_name, file) => {
      for (const spec of importsOf(file))
        expect(spec, `${spec} is not relative`).toMatch(/^\.\.?\//);
    },
  );
});
