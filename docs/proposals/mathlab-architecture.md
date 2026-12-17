# Teklip: CryptoLab 3D → matematika laboratoriýasy (arhitektura)

Ýagdaý: **teklip**, tassyklanmadyk. Sene: 2026-12-14.
Maksat: kod ýazmazdan öň arhitekturany kesgitlemek. Soňra ony ulgamy bozmazdan giňeldip bolar.

## 1. Maksat we çäkler

- **Kim üçin:** ähli adamlar, esasan talyplar. Mugallym ony sapakda gural hökmünde ulanyp biler.
- **Näme:** matematikany gury formula bilen däl, tebigatdan, gündelik durmuşdan we älemden başlap düşündirmek.
- **Kategoriýalar:** sanlar teoriýasy, diskret matematika, ähtimallyk, funksiýalar, graflar, geometriýa we hemişelikler, kriptografiýa. Kriptografiýa häzirki 8 laboratoriýa we Bitcoin hekaýasy bolup galýar.
- **Tertip:** kategoriýalar bir-birden kämilleşdirilýär. Biri doly taýýar bolansoň, indikisine geçilýär.
- **Tehniki çäkler:**
  - Häzirki stek galýar: React 19, React Three Fiber, TypeScript strict, Clean Architecture.
  - GitHub Pages-de serwersiz işleýär.
  - Telefonda hem işlemeli (320 px-e çenli).
  - Türkmen we iňlis dilleri.

## 2. Öwreniş usuly: her temanyň dört ädimi

Bu tertibi her tema berjaý edýär. Arhitektura ony mejbury edýär, ýagny her tema şu gurluşda ýazylmaly.

1. **Gör (hadysa).** Ulanyjy tanyş bir zady görýär, meselem günebakaryň tohumlary ýa-da tegelek tigir.
2. **Synap gör (dolandyr).** Parametri üýtgedýär we netijäni öz gözi bilen görýär.
3. **Adyny ber (formula).** Görüleni matematikanyň dili bilen aýdýar: formula we sanlar.
4. **Näme üçin? (subut / kod).** Bu gatlak islegli, has çuň öwrenmek isleýänler üçin.

Esaslandyrma:

- **Konkretden abstrakta geçiş (concreteness fading).** Fyfe, McNeil, Son we Goldstone (2014) konkret zatdan başlap, ýuwaş-ýuwaşdan abstrakt ýazga geçmegi teklip edýärler.
  - Çäk: 2020-nji ýyldaky bir seljerme bu usulyň her ýerde işlemeýändigini aýdýar. Şonuň üçin her temada ony barlamaly.
- **Birnäçe baglanyşykly görnüş.** Ainsworth-yň (2006) DeFT çarçuwasy şeýle diýýär: birnäçe görnüş (3D, grafik, formula, tablisa) peýdaly, emma bu peýda hemişe gazanylmaýar. Görnüşleriň arasyndaky baglanyşygy ulanyjy görmeli. Şonuň üçin arhitekturada "bilelikdäki üns" (focus) bar: aşakda 4.3-e serediň.
- **Öňünden çaklamak we gaýtadan ýatlamak.** Phase 3 gözleginde şu netijeler bar:
  - goşmaça gollanma berlen simulýasiýa g+ = 0,41;
  - ýatdan çykaryp aýtmak (retrieval) g = 0,50.
  - Çeşme: `docs/research/phase-3-research.md`.

## 3. Mazmun modeli (application gatlagy)

```
Kategoriýa (category)
 └── Tema (topic)              — meselem "π sany"
      └── Gözleg (exploration) — meselem "Arhimed: köpburçlukdan π"
           ├── parametrler (shema bilen, URL-de saklanýar)
           ├── hasaplama: compute(params) → model (domain, arassa funksiýa)
           ├── görnüşler: world3d | plane2d | formula | numberStream | table | code
           ├── ädimler: gör → synap gör → formula → näme üçin
           ├── barlaglar: öňünden çaklamak, ýatlamak
           └── çeşmeler
```

- **Diňe maglumat.** Tema hiç bir React kodyny import etmeýär. Sözler lokal faýllarda (`math.<topic>.*`) saklanýar. Bu häzirki i18n usuly (ADR 0004).
- **Kategoriýa reýestri.** Täze tema goşmak üçin diňe bir manifest faýly goşulýar, umumy kod üýtgemeýär.
- **Talap edilýän öňki bilim (prerequisites).** Bu "näme öwrenmeli?" diýen ýoly görkezýär.
- **Häzirki 8 laboratoriýa** "Kriptografiýa" kategoriýasyna geçýär. URL-ler (`/lab/:id`) üýtgemeýär. Bu ýörite çözgüt: paýlaşylan linkler bozulmaz.

## 4. Gözleg motory (umumy runtime, presentation gatlagy)

### 4.1 Parametr dükany

- Parametrleriň ýeke-täk çeşmesi şu dükan. Ol URL bilen sinhronlanýar (`?p=`). Bu häzirki paýlaşmak modulynyň (#50) gaýtadan ulanylyşy.
- Mugallym parametrleri saýlap, linki paýlaşýar. Talyp şol ýagdaýy açýar.

### 4.2 Hasaplama

- Ýeňil hasaplama esasy sapakda edilýär (memo bilen).
- Agyr hasaplama Web Worker-de edilýär. Meselem: π-niň müňlerçe sany, Monte Karlo, ýokary takyklykdaky köpburçluk.
  - Port: `ComputeEngine`. Ol Bitcoin bölümindäki `MiningEngine` bilen şol bir nusga boýunça gurulýar. Bu nusga eýýäm synagdan geçdi.

### 4.3 Görnüşler (representations)

Her görnüş şol bir modeli okaýar we bilelikdäki **üns** (focus) açaryny diňleýär. Formulada `r` harpyň üstünde durulsa, 3D şekilde radius hem ýagtylanýar. Görnüşler şeýle baglanyşýar.

| Görnüş          | Näme                               | Tehnologiýa                                                           |
| --------------- | ---------------------------------- | --------------------------------------------------------------------- |
| `World3D`       | 3D sahna                           | React Three Fiber; umumy sahna gurallary eýýäm bar (kamera, belgiler) |
| `Plane2D`       | grafik, koordinat tekizligi, çyzgy | öz SVG komponentimiz (aşakda 7-nji bölüm)                             |
| `Formula`       | matematiki ýazgy                   | KaTeX (paket, siziň razylygyňyz gerek)                                |
| `NumberStream`  | gutarnyksyz san akymy              | DOM, wirtual sanaw                                                    |
| `Table`, `Code` | sanlar we kod                      | DOM                                                                   |

### 4.4 Çyzgy guraly (sketch)

Ulanyjy özi şekil çyzyp biler. Bu ýörite modul:

- **2D:** nokatlary goýup köpburçluk ýasamak.
  - Meýdan: Gauss formulasy (shoelace).
  - Perimetr we merkez (centroid) hem hasaplanýar.
- **Aýlandyrmak (lathe):** profili ok töwereginde aýlap 3D jisim almak.
  - Göwrüm we üst meýdany Pappus–Guldin teoremalary bilen hasaplanýar. Profil kesimlerden ybarat bolany üçin, her kesim kesik konus bolup, netije takyk bolýar.
- **Çykarmak (extrude):** köpburçlukdan prizma almak.
- **Erkin 3D tor (mesh):** göwrüm diwergensiýa teoremasy bilen hasaplanýar. Her üçburçluk merkez bilen tetraedr emele getirýär, göwrüm şolaryň alamatly göwrümleriniň jemi.
  - Şert: tor ýapyk we dogry ugrukdyrylan bolmaly.
- **Çägiň görkezilişi:** "takmynan → takyk" görnüşinde. Bölekleriň sany artdygyça netije formula ýakynlaşýar we ulanyjy muny görýär.

### 4.5 Mugallym görnüşi

- `?present=1`: uly harplar, ýönekeý interfeýs.
- **Sapak ýoly:** birnäçe gözleg yzygiderli, parametrleri bilen bir linkde.
- **Çap etmek:** iş kagyzy, CSS print bilen. Jogaplar aýratyn sahypada.
- **Serwer ýok.** Mugallym talyplaryň netijelerini görüp bilmeýär. Geljekde serwer goşulsa, ony `ClassroomRepository` porty arkaly goşup bolar. Bu aýry ADR bolar.

## 5. Domain modullary (arassa matematika, testli)

**Takyklyk syýasaty.** "Hakykat" bitin san (BigInt) ýa-da drob bilen hasaplanýar. Float diňe çyzmak üçin ulanylýar. Mysal: Bitcoin bölüminde 21 million çägi düzgünden takyk hasaplandy (2 099 999 997 690 000 sat).

| Modul                    | Mazmuny                                                                                                                                                                    |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `numbers`                | BigInt drob, üznüksiz droblar, EUBB, ýönekeý sanlar. `modular` moduly eýýäm bar                                                                                            |
| `constants`              | π: Gibbons-yň gutarnyksyz "spigot" algoritmi (2006). Ol san yzly-yzyna öndürýär we öňünden çäk soramaýar. φ: Fibonaççi gatnaşyklary we [1; 1, 1, …] üznüksiz drob. e we √2 |
| `geometry`               | köpburçluk meýdany, jisimler (prizma, silindr, konus, şar, torus, aýlandyrylan profil), göwrüm we üst, tor göwrümi                                                         |
| `probability`            | Monte Karlo, Býuffonyň ignesi, doglan gün paradoksy. `consensus/probability` eýýäm bar                                                                                     |
| `graphs`                 | iň gysga ýol, reňkleme, ýaýramak. `network/relay` eýýäm bar                                                                                                                |
| `sequences`, `functions` | yzygiderlikler, funksiýa nusgalary, san boýunça önüm                                                                                                                       |

## 6. Ilkinji kategoriýa: "Geometriýa we hemişelikler"

Siziň ýazan isleglerinize görä ilki şu kategoriýany teklip edýärin.

### 6.1 π: näme üçin hemişe şol bir san?

1. **Gör.** Dürli ululykdaky tigirler (teňňe, tigir, Ýer) togalanýar. Bir aýlawda geçen ýol ölçelýär.
2. **Synap gör.** Ulanyjy tegelegi ulaltýar ýa-da kiçeldýär. Uzynlyk üýtgeýär, emma uzynlyk/diametr gatnaşygy üýtgemeýär.
   - Sebäbi: ähli tegelekler biri-birine meňzeş (similar). Bu "näme üçin hemişelik?" soragyna jogap.
3. **Arhimed.** Içinden we daşyndan köpburçluk çyzylýar. 6 → 12 → 24 → 48 → 96 tarapda π iki çägiň arasyna gysylýar.
   - Arhimed 96 tarap bilen 223/71 < π < 22/7 netijä geldi ("Measurement of a Circle", 3-nji teklip).
   - Ulanyjy tarap sanyny has-da artdyryp biler.
4. **Gutarnyksyz sanlar.** π-niň sanlary Worker-de Gibbons algoritmi bilen akyp gelýär.
   - **Möhüm.** Sanlara seretmek "gutarmaýar" diýen zady subut edip bilmeýär. Bu subut edilen teorema: Lambert π-niň irrasionaldygyny subut etdi (çeşmelerde 1761 ýa-da 1768 diýlip görkezilýär), Lindemann 1882-nji ýylda transsendentdigini subut etdi.
   - Görkeziş: 1/7 ýaly rasional sanlaryň sanlary gaýtalanýar. Uzyn bölmede galyndy gaýtalanýar, şonuň üçin aýlaw hökmany ýüze çykýar. π-de beýle aýlaw ýok. Ulanyjy iki akymy ýanaşyk görýär.
5. **Ähtimallyk bilen π.** Tötänleýin nokatlar ýa-da Býuffonyň ignesi. Bu ähtimallyk kategoriýasyna köpri bolar.

### 6.2 Altyn gatnaşyk (φ)

1. **Gör.** Günebakaryň tohumlary. Vogel modeli (1979): n-nji tohum √n radiusda we n·137,5° burçda ýerleşýär.
2. **Synap gör.** Burçy süýşürmek. 137,5°-dan azajyk tapawutly burç saýlansa, nagyş bozulýar we boşluklar emele gelýär.
3. **Formula.** Fibonaççi gatnaşyklary φ-e ýakynlaşýar. Üznüksiz drob [1; 1, 1, …] bolany üçin, φ "iň kyn ýakynlaşdyrylýan" san.
4. **Mif ýa-da hakykat?** Markowsky (1992) sungatda we binagärlikde φ barada aýdylýan köp sözüň ýalňyşdygyny ýa-da ýalňyşa alyp barýandygyny görkezdi, meselem Parfenon barada.
   - Biz diňe barlanan hakykatlary görkezýäris. Bu sahna ulanyjydan "mif ýa-da hakykat?" diýip sorap, tankydy pikirlenmäge hem öwredýär.

### 6.3 Meýdan, göwrüm, üst meýdany: islendik şekil

1. **Kawaleri.** Kesimleri süýşürseň, göwrüm üýtgemeýär.
2. **Arhimed.** Şar, silindr we konus arasyndaky gatnaşyk.
3. **Çyzgy guraly.** Ulanyjy profil çyzýar, ony aýlap jisim alýar we göwrümini görýär. Bölekleriň sany artdygyça netije formula ýakynlaşýar.

## 7. Kitaphanalar: aýry-aýry seljerme

| Paket             | Göwrüm (gzip, bundlephobia, 2026-12-14) | Teklip                                                                                      |
| ----------------- | --------------------------------------- | ------------------------------------------------------------------------------------------- |
| KaTeX 0.19.1      | 75,2 KB (şriftlerden başga)             | **Gerek**, formula üçin. Diňe formula görkezilýän temada ýüklener (lazy). Razylygyňyz gerek |
| Mafs 0.21.0 (MIT) | 92,6 KB                                 | Gerek däl. Öz SVG `Plane2D` komponentimiz ýeterlik we atomic design bilen gabat gelýär      |
| mathjs 15.3.0     | 194,9 KB                                | Gerek däl. Gerekli matematikany domain-de özümiz ýazýarys, şonda testler hem bize degişli   |
| JSXGraph 1.14.4   | 253,3 KB                                | Gerek däl, gaty uly                                                                         |
| GeoGebra          | daşarky                                 | Gerek däl. Täjirçilik maksatly ulanmak üçin aýratyn ylalaşyk gerek (geogebra.org/license)   |

KaTeX-yň tizligi we göwrümi barada blog maglumatlary biri-birine gapma-garşy. Şonuň üçin olary öz gurluşymyzda ölçäp görmeli.

## 8. Öndürijilik büdjeti

- **Esasy paket:** häzirki 18,31 KB gzip. Täze runtime ony 25 KB-dan geçirmeli däl.
- **Her tema aýry paket bolar** (lazy chunk). Kategoriýa sahypasy açylanda diňe manifestler ýüklenýär.
- **Agyr hasaplama Worker-de bolýar.** 3D sahna 60 fps-de işlemeli. `prefers-reduced-motion` goldanylýar.

## 9. Göçüş tapgyrlary

- **M0 – Arhitektura (bir PR, köp issue).**
  - kategoriýa modeli we reýestr;
  - gözleg motory (parametr dükany, focus, `ComputeEngine`);
  - görnüşler: `World3D`, `Plane2D`, `NumberStream`;
  - ADR-ler.
  - Häzirki 8 laboratoriýa "Kriptografiýa" kategoriýasyna geçýär, olaryň özüni alyp barşy üýtgemeýär.
- **M1 – "Geometriýa we hemişelikler":** π, φ, meýdan/göwrüm we çyzgy guraly. Her tema aýry PR.
- **M2…** indiki kategoriýalar bir-birden: ähtimallyk, sanlar teoriýasy, graflar, funksiýalar, diskret matematika.

Her tapgyr şu tertipde: gözleg → issue → PR → CI → production.

## 10. Siziň kararyňyz gerek

1. **Taslamanyň ady.** Meselem "MathLab 3D".
   - Ýagşy tarap: ady mazmuna laýyk.
   - Erbet tarap: repo adyny üýtgetmek GitHub Pages salgysyny üýtgedýär (`…/cryptolab-3d/` → täze salgy). Häzirki linkler bozulýar.
   - Teklip: häzir diňe görünýän ady üýtgetmek, repo adyny soňra üýtgetmek.
2. **KaTeX paketini** goşmaga razylyk (75,2 KB, diňe formula sahypalarynda ýüklener).
3. **Bitcoin 2-nji bap.** Häzir `feat/68-story-new-coins` şahasynda commit edilmedik iş bar.
   - Teklip: ony gutaryp merge etmek, sebäbi ol "Kriptografiýa" kategoriýasyna girýär.
   - Başga ýol: ony wagtlaýyn saklamak.
4. **Ilkinji kategoriýa** "Geometriýa we hemişelikler" bolsunmy?

## Çeşmeler

- Gibbons, J. (2006). Unbounded Spigot Algorithms for the Digits of Pi. _American Mathematical Monthly_. https://www.cs.ox.ac.uk/jeremy.gibbons/publications/spigot.pdf
- Archimedes, _Measurement of a Circle_, 3-nji teklip. https://www.cs.miami.edu/home/burt/manuscripts/archimedes/meas_circle.pdf
- Proof that π is irrational (Lambert; Lindemann 1882). https://en.wikipedia.org/wiki/Proof_that_pi_is_irrational
- Vogel, H. (1979). A better way to construct the sunflower head. _Mathematical Biosciences_ 44. Gysga beýany: https://mathworld.wolfram.com/VogelSpiral.html we https://www.algorithmicbotany.org/papers/abop/abop-ch4.pdf
- Markowsky, G. (1992). Misconceptions about the Golden Ratio. _College Mathematics Journal_ 23(1), 2–19. https://www.jstor.org/stable/2686193
- Fyfe, E. R., McNeil, N. M., Son, J. Y., & Goldstone, R. L. (2014). Concreteness fading in mathematics and science instruction. _Educational Psychology Review_ 26(1). https://www.doi.org/10.1007/S10648-014-9249-3
- Gapma-garşy pikir (2020): https://link.springer.com/article/10.1007/s10648-020-09581-7
- Ainsworth, S. (2006). DeFT. _Learning and Instruction_ 16(3). https://nottingham-repository.worktribe.com/output/23577631/deft-a-conceptual-framework-for-considering-learning-with-multiple-representations
- Pappus–Guldin teoremalary: https://en.wikipedia.org/wiki/Pappus%27s_centroid_theorem
- Tor göwrümi (diwergensiýa / alamatly tetraedrler): https://sources.debian.org/src/octave-matgeom/1.2.4-2/inst/meshes3d/meshVolume.m
- GeoGebra ygtyýarnamasy: https://geogebra.org/license
- Paket göwrümleri: https://bundlephobia.com (katex, mafs, mathjs, jsxgraph; 2026-12-14)
- Phase 3 öwreniş gözlegi: `docs/research/phase-3-research.md`
