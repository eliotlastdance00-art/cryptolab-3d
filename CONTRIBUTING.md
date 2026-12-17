# Goşant goşmak

## Iş akymy

1. Issue saýlaň ýa-da açyň (`lab`, `architecture`, `ci/cd`, `docs` belgileri).
2. Şaha: `feat/<issue-nomeri>-<gysga-at>`, `fix/...`, `docs/...`, `ci/...`.
3. Commit habarlary [Conventional Commits](https://www.conventionalcommits.org/) boýunça: `feat(domain): add modular exponentiation`.
4. PR açyň: şablony dolduryň we `Closes #N` ýazyň.
5. CI ýaşyl bolmaly: format, lint, typecheck, unit tests (coverage ≥ 90%), build, E2E.

## Clean Architecture düzgünleri

- `src/domain` diňe arassa TypeScript. React, Three.js we brauzer API ulanylmaýar.
- `src/application` diňe `domain`-a bagly. Daşky dünýä bilen **port** (interface) arkaly gürleşýär.
- `src/infrastructure` portlary amala aşyrýar (localStorage, WebCrypto…).
- `src/presentation` React we 3D sahnalardan ybarat. Matematika hasaplamaýar, use case çagyrýar.
- Bu düzgünleri **ESLint** we **arhitektura testi** awtomatik barlaýar.

## Täze laboratoriýa goşmak

1. `src/domain/<topic>/`: matematika + testler.
2. `src/application/labs/`: use case, `catalog.ts`-de `status: 'available'`.
3. `src/presentation/scenes/` we `pages/`: 3D sahna.
4. `docs/presentations/NN-<topic>.md`: prezentasiýa (Marp).
