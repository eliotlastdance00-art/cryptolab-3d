# ADR 0004: i18n öz ýeňil hook-umyz bilen (`Intl` esasynda)

**Ýagdaý:** kabul edildi · 2026-12-13 · issue #46 (P3-15)

## Kontekst

Interfeýs iki dilde bolmaly: türkmen dili esasy, iňlis dili goşmaça. Talaplar
(`docs/research/phase-3-research.md`, P3-15): `tk.json` / `en.json`, ICU plural, dil
URL-state-iň bölegi, iki dilde hem açar ýetmese CI ýykylýar, `<html lang>` täzelenýär, sanlar
diliň düzgüni bilen ýazylýar, hex we identifikatorlar terjime edilmeýär.

## Karar

Kitaphana goýmaýarys. `src/presentation/i18n` içinde kiçi çarçuwa ýazýarys:

- `format.ts`: ICU-nyň kiçi bölegi: `{x}`, `{n, number}` we `{n, plural, =0 {…} one {…} other {…}}`.
  Plural üçin `Intl.PluralRules`, sanlar üçin `Intl.NumberFormat` ulanylýar.
- `locales/tk.json` çeşme bolup durýar. `MessageKey = keyof typeof tk`, şonuň üçin
  `t('näbelli.açar')` ýazylsa, kompilýasiýa ýalňyşy çykýar.
- `I18nProvider` / `useI18n()` / `LanguageSwitcher`. Saýlanan dil `PreferencesRepository`
  porty arkaly saklanýar (infrastrukturada localStorage bilen).
- Use case-ler söz gaýtarmaýar, diňe `Message { key, params }` gaýtarýar. Domain we application
  dile bagly däl.

## Seredilen başga ýol: `i18next` + `react-i18next`

|               | Öz hook-umyz                                                                  | i18next + react-i18next                                                     |
| ------------- | ----------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Bundle (gzip) | Ölçenen: esasy chunk 25.55 → 29.03 KB (+3.48 KB, iki locale we 89 açar bilen) | 16.3 + 10.5 ≈ 26.8 KB (bundlephobia: i18next 27.2.12, react-i18next 18.0.3) |
| Paket         | Ýok                                                                           | 2 paket goşulýar                                                            |
| Mümkinçilik   | Diňe gerek zatlar                                                             | Namespace, lazy-load, köp plugin                                            |

**Näme üçin bolýar?** Bize 2 dil gerek. `Intl.PluralRules('tk')` türkmen dilini goldaýar:
Node-da barlandy, `one`/`other` gaýtarýar. Kod az we doly biziň elimizde.

**Näme üçin bolanok?** Bar zatlary özümiz goldamaly, mysal üçin apostrof bilen escape we
`select`. Diller 5–10-dan köp bolsa, i18next has amatly bolar. Geçmek aňsat, sebäbi açarlar
we ICU formaty şol bir.

## Netijeler

- Iki locale-iň hem esasy bundle-da. **Näme üçin bolýar?** Iňlisçe paýlaşylan link açylanda
  ilki türkmençe görünüp, soň çalyşmaýar. **Näme üçin bolanok?** Her laboratoriýanyň
  tekstleri goşulsa (#46-yň 2-nji we 3-nji PR-lary), esasy bundle ulalar. Şol PR-larda ölçemeli.
  Gerek bolsa, her laboratoriýanyň tekstleri öz lazy chunk-yna bölüner.
- `Result<T, E = string>`: täze use case-ler `MessageResult` gaýtarýar. Köne laboratoriýalar
  #46-yň 2-nji we 3-nji PR-larynda geçiriler.
- Linkde `lang` saklanýar. Link açylanda şol dil saýlanýar we ýatda saklanýar.
