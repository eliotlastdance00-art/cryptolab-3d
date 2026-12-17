# ADR 0005: her labyň öz manifesti we bir reýestr

**Ýagdaý:** kabul edildi · 2026-12-17 · issue #70

## Kontekst

Taslama matematika laboratoriýasyna öwrülýär (`docs/proposals/mathlab-logic-and-backend.md`).
Öň bir lab goşmak üçin bäş umumy faýl üýtgedilýärdi: `LabId` sanawy, katalog, soraglaryň
katalogy, link shemalary we görnüşleriň sanawy. Soraglaryň sözleri kodda diňe türkmençe durýardy.

## Karar

- Her lab öz bukjasynda `manifest.ts` saklaýar: id, tertip, bölüm, kynlyk, MSC2020 kody, soraglar,
  link shemasy. `defineLab` ony barlaýar.
- `catalog.ts` reýestri: her laba bir setir. `LabId` şondan **gelip çykýar**, elde ýazylmaýar.
- Görnüş manifestde däl: application gatlagy React-i bilip bilmez. `view.ts` labyň id-sini aýdýar,
  `import.meta.glob` ony gurnalanda tapýar. Görnüşiň özi öňküsi ýaly diňe açylanda ýüklenýär.
- Ýol manifestde ýazylmaýar: `labPath(id)` ony id-den alýar, şonuň üçin ikisi gapma-garşy gelip bilmez.
- Sorag, jogap görnüşi, düşündiriş we mesele indi `Message` (açar + bahalar).

## Näme üçin bolýar?

- Täze lab: öz bukjasy, reýestrde bir setir we sözler. 9-njy synag laby bilen barlandy.
- Ýalňyş ir tutulýar: näbelli id we ýetmeýän `lab.<id>` sözi kompilýasiýada, gaýtalanýan id,
  ýetmeýän sorag sözi we görnüşsiz lab testde.

## Näme üçin bolanok?

- `import.meta.glob` Vite-a bagly we `view.ts` ýitse kompilýator duýmaýar. Muny `registry.test.ts` tutýar.
- Seredilen başga ýol: görnüşleri `Record<LabId, …>` sanawynda elde ýazmak. Kompilýator doly barlaýar,
  ýöne her lab üçin ikinji umumy faýl üýtgedilýär.
- Bölüm we kynlyk ilki ekranda görkezilmeýärdi. Indi ikisi hem görkezilýär (#73, ADR 0007).

## Çeşme

- MSC2020 kodlary resmi sanawda barlandy: https://msc2020.org/MSC_2020.csv
