# Arhitektura

## Maksat

Matematika (domain) **synag edip bolýan**, **UI-dan garaşsyz** we **gaýtadan ulanyp bolýan**
bolmaly. Şeýle bolanda şol bir kod web-de, Android APK-da we testlerde üýtgewsiz işleýär.

## Gatlaklar (Clean Architecture)

```
┌──────────────────────────────────────────────────────────┐
│ presentation   React sahypalary, R3F 3D sahnalary        │
│ infrastructure localStorage, WebCrypto adapterleri       │
│        │ (ikisi hem diňe içeri bagly)                    │
│        ▼                                                 │
│ application    use case-ler, lab katalogy, PORTLAR       │
│        ▼                                                 │
│ domain         arassa matematika: mod, hash, EC, LWE…    │
└──────────────────────────────────────────────────────────┘
```

| Gatlak         | Bilýär              | Bilmeýär                                 |
| -------------- | ------------------- | ---------------------------------------- |
| domain         | diňe özüni          | React, Three, brauzer, saklaýyş          |
| application    | domain              | React, Three, localStorage               |
| infrastructure | application, domain | React, Three                             |
| presentation   | application, domain | konkret infrastructure (DI arkaly alýar) |

**Composition root** diňe `src/main.tsx`. Konkret klaslary diňe şol faýl bilýär we
`DependenciesProvider` arkaly UI-a berýär. Testlerde onuň ýerine ýasama (fake) goýulýar.

## Düzgünleri kim barlaýar?

1. **ESLint** (`no-restricted-imports`): redaktorda we CI-de.
2. **Arhitektura testi** (`tests/architecture/layers.test.ts`): her importy barlaýar.

## Test strategiýasy (piramida)

- **Unit** (Vitest): domain we application, coverage ≥ 90%.
- **Komponent** (Testing Library): sahypalar, 3D sahna mock edilýär.
- **E2E** (Playwright): production build-iň üstünde tüsse (smoke) testi.

## CI/CD

```
PR ──▶ CI: format → lint → typecheck → unit+coverage → build → E2E
main ─▶ Deploy: test → build → slides → GitHub Pages (production)
tag v* ─▶ (meýilnama) Android APK → GitHub Release
```

## Kararlar (ADR)

- [0001 Clean Architecture](adr/0001-clean-architecture.md)
- [0002 Web-first, Capacitor bilen APK](adr/0002-web-first-capacitor.md)
- [0003 Three.js / React Three Fiber](adr/0003-react-three-fiber.md)
- [0004 i18n: öz ýeňil hook-umyz](adr/0004-i18n-own-hook.md)
- [0005 Lab reýestri](adr/0005-lab-registry.md)
- [0006 Umumy hasaplama hereketlendirijisi](adr/0006-compute-engine.md)
- [0007 Bölüm = gysga kurs](adr/0007-sections-as-courses.md)
