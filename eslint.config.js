import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';

/**
 * Clean Architecture dependency rule, enforced by the linter:
 *   presentation → application → domain
 *   infrastructure → application → domain
 * The domain imports nothing from outer layers or from UI/3D libraries.
 */
const outer = (...layers) => layers.flatMap((l) => [`@${l}/*`, `**/${l}/**`]);
const uiLibs = ['react', 'react-dom', 'react-router-dom', 'three', '@react-three/*'];

const restrict = (patterns, message) => ({
  'no-restricted-imports': ['error', { patterns: [{ group: patterns, message }] }],
});

export default tseslint.config(
  { ignores: ['dist', 'coverage', 'playwright-report', 'test-results', 'docs/research'] },
  js.configs.recommended,
  ...tseslint.configs.strict,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    plugins: { 'react-hooks': reactHooks },
    rules: { ...reactHooks.configs.recommended.rules },
  },
  {
    // Tests index into known fixtures; non-null assertions keep them readable.
    files: ['**/*.test.{ts,tsx}'],
    rules: { '@typescript-eslint/no-non-null-assertion': 'off' },
  },
  {
    // The domain is hand-written, trace-emitting maths: relative imports only,
    // no packages at all (crypto libraries are reference oracles behind a port).
    files: ['src/domain/**'],
    ignores: ['**/*.test.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^(?!\\.{1,2}/)',
              message: 'Domain must stay pure: relative imports only, no packages or outer layers.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/application/**'],
    rules: restrict(
      [...outer('infrastructure', 'presentation'), ...uiLibs],
      'Application may depend only on the domain.',
    ),
  },
  {
    files: ['src/infrastructure/**'],
    rules: restrict([...outer('presentation'), ...uiLibs], 'Infrastructure must not depend on UI.'),
  },
);
