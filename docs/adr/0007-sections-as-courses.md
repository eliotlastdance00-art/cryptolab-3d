# ADR 0007: bölüm gysga kurs, lab bolsa sapak

**Ýagdaý:** kabul edildi · 2026-12-17 · issue #82

## Kontekst

Lablaryň bölümi, tertibi we kynlygy bardy, ýöne sahypa diňe 01, 02 görkezýärdi. Haýsy labyň haýsysyna
daýanýandygy hiç ýerde ýazylmandy. Lab tekstleri biri-birini belgi bilen agzaýardy («4-nji laboratoriýa»),
tertip üýtgese olar ýalňyş bolardy.

## Karar

- Manifestde `needs`: labyň haýsy lablaryň düşünjesini ulanýandygy. Çeşmesi labyň kody we teksti.
- Näbelli id **kompilýasiýada** saklanýar: `needs` görnüşi `LabId`. Aýlaw we öz bölüminde gerek
  labdan öň goýlan lab **testde** saklanýar (`lessons.test.ts`).
- Kriptografiýanyň tertibi üýtgedi: PoW we konsensus (esasy) elliptik egrilerden (çuň) öň gelýär.
  Bölümiň içinde kynlyk yza gaýtmaýar, muny hem test barlaýar.
- `getLessonContext` we `findNextUnfinished` use case-leri: öňünden gerek, indiki sapak, nireden dowam etmeli.
- Bölümiň maksady (`section.<id>.goal`) diňe laby bar bölüme ýazylýar: ol bar bolan lablary beýan edýär.
- Lab başga laby diňe ady bilen, `LabLink` arkaly agzaýar.
- Açylan link sahypany ýokarsyndan açýar (`useScrollToTop`): «Indiki sapak» uzyn sahypanyň aşagynda durýar.

## Näme üçin bolýar?

- Täze okuwçy nireden başlajagyny we näme üçin şeýledigini görýär.
- `id` üýtgemeýär, şonuň üçin köne linkler we saklanan ösüş işleýär.

## Näme üçin bolanok?

- Hiç zat **gulplanmaýar**: temany bilýän adam islendik ýerden başlap bilýär. Maslahat berilýän tertibiň
  matematikada erkin saýlawdan gowudygyny görkezýän deňeşdirme tapylmady.
- «Tamamlandy» belgisini okuwçynyň özi goýýar, ol bilimi ölçemeýär.
- «Logika» we «Şekil» bölümlerinde bir lab bar: olar entek kurs ýaly görünmeýär.
- Mekdep maksatnamasyna gabat gelşi: **anyk däl**. Şonuň üçin synp ýazylmaýar.

## Çeşme

- Öz depgininde okalýan kurslarda okuwçynyň öz saýlawy (matematika boýunça däl):
  https://releve.erudit.org/fr/revues/irrodl/2016-v17-n1-irrodl05028/1066274ar.pdf
