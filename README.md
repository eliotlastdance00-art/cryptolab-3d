# CryptoLab 3D

[![CI](https://github.com/eliotlastdance00-art/cryptolab-3d/actions/workflows/ci.yml/badge.svg)](https://github.com/eliotlastdance00-art/cryptolab-3d/actions/workflows/ci.yml)
[![Deploy](https://github.com/eliotlastdance00-art/cryptolab-3d/actions/workflows/deploy.yml/badge.svg)](https://github.com/eliotlastdance00-art/cryptolab-3d/actions/workflows/deploy.yml)

**Blokçeýniň aňyrsyndaky matematikany 3D-de öwredýän interaktiw laboratoriýa.**
_An interactive 3D lab that teaches the mathematics behind blockchains, from modular arithmetic to post-quantum lattices._

🔗 **Production:** https://eliotlastdance00-art.github.io/cryptolab-3d/ ·
📊 **Prezentasiýalar:** https://eliotlastdance00-art.github.io/cryptolab-3d/slides/

## Näme üçin? (Why)

Blokçeýn demolary köplenç diňe "bloklar birleşýär" diýip görkezýär. Hash, elliptik egri
ýa-da gözenek ýaly matematikany düşündirmeýär. CryptoLab 3D her düşünjäni
**elleşip görüp bolýan** 3D laboratoriýa öwürýär. Kwant kompýuterleriniň howpy we
kwantdan soňky (lattice) kriptografiýa hem öwredilýär. Bu häzirki iň täze tema.

## Laboratoriýalar

| #   | Laboratoriýa                                                                                        | Matematika                                 | Tapgyr |
| --- | --------------------------------------------------------------------------------------------------- | ------------------------------------------ | ------ |
| 1   | [Modul arifmetika](https://eliotlastdance00-art.github.io/cryptolab-3d/#/lab/modular-arithmetic) ✅ | mod n, modul derejä götermek, ters element | 1      |
| 2   | [SHA-256 lawina effekti](https://eliotlastdance00-art.github.io/cryptolab-3d/#/lab/hashing) ✅      | bit amallary, diffuziýa                    | 1      |
| 3   | [Merkle agajy](https://eliotlastdance00-art.github.io/cryptolab-3d/#/lab/merkle-tree) ✅            | ikilik agaç, goşulma subutnamasy           | 1      |
| 4   | Elliptik egriler (torus)                                                                            | çäkli meýdanlar, ECDSA                     | 1      |
| 5   | Proof-of-Work                                                                                       | ähtimallyk                                 | 2      |
| 6   | Konsensus / 51% hüjüm                                                                               | oýun teoriýasy                             | 2      |
| 7   | Nol bilim subutnamasy                                                                               | interaktiw subutnama                       | 2      |
| 8   | Kwantdan soňky kriptografiýa                                                                        | lattice, LWE                               | 2      |

| Modul arifmetika                                                        | SHA-256 lawina effekti                                                     | Merkle agajy                                                          |
| ----------------------------------------------------------------------- | -------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| ![Bitin sanlar spiral, galyndylar halka](docs/images/lab-01-reduce.png) | ![256 bit gözenegi we diffuziýa grafigi](docs/images/lab-02-avalanche.png) | ![Goşulma subutnamasy: ýol we doganlar](docs/images/lab-03-proof.png) |

## Tehnologiýa

React 19 · TypeScript (strict) · Three.js / React Three Fiber · Vite · Vitest · Playwright ·
GitHub Actions · GitHub Pages · _(meýilnama: Capacitor → Android APK)_

## Arhitektura

Clean Architecture. Jikme-jiklikler: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

```
presentation (React, 3D)  ─┐
infrastructure (storage)  ─┼──▶ application (use cases, ports) ──▶ domain (pure math)
```

## Işletmek

```bash
npm ci
npm run dev          # http://localhost:5173
npm test             # unit + arhitektura testleri
npm run test:e2e     # Playwright
npm run slides:serve # prezentasiýalar
```

## Işiň tertibi

1. Her iş bir **issue** bilen başlaýar.
2. `feat/<issue>-<at>` şahasy açylýar.
3. **Pull request** açylýar we CI geçmeli.
4. `main` şahasyna birikdirilenden soň **production-a awtomatik** çykýar.

Jikme-jiklikler: [CONTRIBUTING.md](CONTRIBUTING.md).

## Lisenziýa

MIT
