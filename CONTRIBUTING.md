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
2. `src/application/labs/<topic>/`: use case, `checkpoints.ts` we `manifest.ts` (`defineLab`).
   `needs`: şu lab haýsy lablaryň düşünjesini ulanýar. `order`: olardan soň; test barlaýar.
3. `src/application/labs/catalog.ts`: sanawa **bir setir**. Umumy kodda başga üýtgeşme gerek däl.
4. `src/presentation/labs/<topic>/`: görnüş we `view.ts` (`defineView`). Ol öz-özünden tapylýar.
5. `tk.json` we `en.json`: `lab.<id>.*` we `checkpoint.<id>.*` sözleri. Ýetmeseler, CI ýykylýar.
6. Bölümiň ilkinji laby bolsa: `section.<id>.goal` sözi we `labs/sectionGoals.ts` setiri.
7. `docs/presentations/NN-<topic>.md`: prezentasiýa (Marp).

Lab tekstinde beýleki laby belgisi bilen agzamaň («4-nji laboratoriýa»): tertip üýtgäp biler.
`<LabLink id="…" />` ulanyň.

Täze lab öz use case-ini `@application/labs/<topic>/…` ýolundan göni alyp biler. Labyň `id`-si
ýoluň, paýlaşylan linkiň we ýatda saklanan ösüşiň bölegi: goýberilenden soň üýtgedilmeýär.
