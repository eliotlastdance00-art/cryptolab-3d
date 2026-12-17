---
marp: true
theme: default
paginate: true
backgroundColor: '#0b1020'
color: '#e6e9f2'
style: |
  section { font-family: Inter, system-ui, sans-serif; }
  h1, h2 { color: #5eead4; }
  strong { color: #818cf8; }
  table { font-size: 0.7em; }
  th { background: #121a33; color: #5eead4; }
  td { background: #0b1020; }
  code { background: #121a33; color: #5eead4; }
  a { color: #5eead4; }
---

# 19. Garşy mysal awçysy

## Müň mysal dogry çyksa, tassyklama subut edildimi? (#73)

---

## Maksat

Okuwçy **köp mysal** bilen **subudyň** tapawudyny özi duýmaly.

Şonuň üçin lab jogaby aýtmaýar. Ilki çaklaýarsyňyz, soň bozjak bolýarsyňyz, soň karar berýärsiňiz.

Pikiriň çeşmesi: Stylianides, «Breaking the equation “empirical argument = proof”» ([NRICH 6664](https://nrich.maths.org/6664)). Ol bir sapagy beýan edýär, statistika ýok.

---

## Bäş tassyklama, her biri öňküsiniň ynamyny döwýär

| #   | Tassyklama                      | Hakykat                                   |
| --- | ------------------------------- | ----------------------------------------- |
| 1   | Tegelekde 2ⁿ⁻¹ bölek            | 6-da bozulýar (31)                        |
| 2   | n² + n + 41 ýönekeý san         | 40-da bozulýar (41 · 41)                  |
| 3   | 991n² + 1 hiç haçan kwadrat däl | 29 sifrli sanda bozulýar                  |
| 4   | Ilkinji n täk sanyň jemi n²     | **Subut edildi**                          |
| 5   | Collatz: hemişe 1-e gelýär      | **Hiç kim bilenok**, 2⁷¹-e çenli barlandy |

---

## Dört ädim

1. **Çaklaň:** hemişe dogrumy?
2. **Synaň:** öz sanyňyz, soň kompýuteriň gözlegi
3. **Karar beriň:** subut edildimi ýa-da diňe barlandymy?
4. **Hakykat:** belgi, sebäbi, çeşmesi

Gözleg «tapmady» diýýär, ýöne «bu subut däl» **diýmeýär**: ony okuwçy özi aýtmaly.

---

## 991n² + 1

Ilkinji garşy mysal:

**12 055 735 790 331 359 447 442 538 767**

- Sanap ýetip bolmaýar. Ony Pell deňlemesi x² − 991y² = 1 berýär
- Testimiz ony zynjyrly drob bilen tapýar we ondan kiçisiniň ýokdugyny barlaýar
- Çeşme: [OEIS A154651](https://oeis.org/A154651)

---

## Näme üçin 2D?

**Näme üçin bolýar?** Nokat, gönüburçluk, san oky: üçünji ölçeg hiç zat goşmaýar, diňe düşünmegi kynlaşdyrýar. Lab telefonda-da çalt açylýar.

**Näme üçin bolanok?** Beýleki lablar 3D, bu tapawutly görünýär. Umumy dizaýn soň aýratyn ediler.

---

## Baş sahypa bölümlere bölündi

- «1-nji tapgyr, 2-nji tapgyr» ýerine: **Logika we subut**, **Kriptografiýa**
- Her bölümiň öz soragy bar: «Nädip ynamly bilýäris?»
- Laby bölüme goşmak üçin manifestde `section` we `order` ýeterlik. Boş bölüm görünmeýär

---

## Barlag

- Tassyklamalar, gözleg we suratlar birlik testleri bilen
- Brauzer testleri: elde bozmak, gözleg we karar, klawiatura, 320 px, iňlis dili
- Nokatlar deň aralykda **goýulmaýar**: dogry altyburçlukda üç kirş bir nokatda kesişip, 31 däl, 30 bölek çykýar. Test muny gözegçilikde saklaýar
