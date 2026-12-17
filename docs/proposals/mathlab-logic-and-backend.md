# Teklip 2: logika ýadrosy, bölümler we backend

Ýagdaý: 1–6-njy bölüm **tassyklandy**, 7-nji bölüm hem **tassyklandy** (2026-12-17).
Bu faýl `mathlab-architecture.md` teklibiniň dowamy. Dizaýn soňa goýuldy: häzir diňe logika we infrastruktura.

## 1. Esasy pikir

Lab jogaby görkezmeli däl, **pikirlenişi** öwretmeli. Matematikanyň logikasy dört soragdan durýar:

1. Näme bolar öýdýärsiň? (çaklama)
2. Ony bozup bilýärmiň? (garşy mysal)
3. Näme üçin hemişe dogry? (subut)
4. Haýsy şert aýrylsa, bozulýar? (çäk)

Her lab şu dört ädimi ulanýar. Öňki teklipdäki "gör → synap gör → formula → näme üçin" tertibi onuň içine girýär.

Esas:

- Meseläni düşündirişden **öň** synap görmek: 53 barlag, g = 0,36 [0,20; 0,51]. Çäk: 2–5-nji synp okuwçylarynda tersine, ilki düşündirmek gowy işledi. Şonuň üçin olara "ilki görkez" görnüşi gerek. (Sinha & Kapur 2021)
- Öz sözi bilen düşündirmek matematikada az-orta derejede kömek edýär. (Rittle-Johnson we başgalar 2017)
- Nädogry netijäni inkär edip bilmek subuda düşünmegi öňünden görkezýär. (Alcock, Bailey, Inglis & Docherty)
- Bu üç çeşmäniň diňe gysgaça beýany okaldy, doly makalalary entek okalmady.

## 2. Logika ýadrosy: goşmaly mümkinçilikler

| #   | Mümkinçilik                | Ulanyjy näme edýär                                                           | Näme üçin bolýar                                                 | Näme üçin bolanok                                           |
| --- | -------------------------- | ---------------------------------------------------------------------------- | ---------------------------------------------------------------- | ----------------------------------------------------------- |
| L1  | **Garşy mysal awçysy**     | Tassyklamany bozýan sany ýa-da şekili gözleýär                               | "Köp mysal" bilen "subudyň" tapawudyny görkezýär                 | Her tassyklama üçin gözleg meýdany gerek                    |
| L2  | **Subut gurujy**           | Ädimleri düzýär, her ädime sebäp saýlaýar                                    | Logikany eli bilen gurýar, maşyn her ädimi barlaýar              | Erkin ýazylan subudy barlap bilmeýär, diňe taýýar ädimler   |
| L3  | **Şerti aýyr**             | Teoremanyň bir şertini öçürýär we netijäniň bozulyşyny görýär                | Şertleriň näme üçin gerekdigini görkezýär                        | Her teoremada görnüp duran bozulma ýok                      |
| L4  | **Hakykat belgisi**        | Her tassyklamanyň ýanynda: subut edilen / N-e çenli barlanan / çaklama / mif | Dogruçyllyk, "kompýuter barlady" bilen "subut edildi" garyşmaýar | Her tassyklama üçin çeşme işi                               |
| L5  | **Bilim kartasy**          | Haýsy tema haýsysyna daýanýar, indiki näme                                   | Öz ýoluny görýär, mugallyma meýilnama                            | Mazmun az wagty boş görünýär, 10-dan köp lab bolanda açmaly |
| L6  | **Ýalňyş boýunça jogap**   | Ýalňyş jogap berse, şol ýalňyşa degişli düşündiriş çykýar                    | "Nädogry" diýmekden peýdaly                                      | Ýalňyşlyk görnüşlerini öňünden ýazmaly                      |
| L7  | **Gaýtalamak** (issue #45) | Birnäçe günden sorag gaýdyp gelýär                                           | Ýatda saklamaga kömek                                            | Ulanyjy dolanyp gelmeli. Soňa goýmaly                       |

L1 üçin iki barlanan mysal (hasaplap gördüm):

- n² + n + 41: n = 0…39 üçin ýönekeý san, n = 40 bolanda 1681 = 41². Kyrk mysal hem subut däl.
- Tegelekdäki n nokady birikdirseň, bölekler: 1, 2, 4, 8, 16, **31**. "Iki esse artýar" diýen çaklama 6-njyda bozulýar.

L2 üçin **Lean ulanmaýarys**: `lean4game` serwer gerek edýär we ygtyýarnamasy GPL-3.0. Öz kiçi barlaýjymyz ýeterlik: düzgünler (modus ponens, garşylyk, induksiýa ädimi), her netije hakykat tablisasy bilen testde barlanýar.

## 3. Bölümler

Düzgün: **bölüm "näme hakda?" diýen soraga jogap berýär**. Kynlyk, synp we "gyzykly" aýratyn bellik (tag) bolýar, bölüm däl. Her lab bir bölümde, bellikleri näçe bolsa şonça. Halkara MSC2020 kody maglumat hökmünde saklanýar.

| Bölüm                                   | Sorag                            | Lablar (täsinlik → logika)                                                                                                                                     |
| --------------------------------------- | -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1. Logika we subut** (03)             | Nädip ynamly bilýäris?           | Dört kart (Wason) → "eger…onda"; Hakykat derwezeleri → ∧ ∨ ¬; Dogruçyl we ýalançy adasy → garşylyk; Domino → induksiýa; Hilbertiň myhmanhanasy → tükeniksizlik |
| **2. Sanlar** (11)                      | Sanlar nähili gurlan?            | Ýönekeý sanlaryň eleg we Ulam nagşy; Sagat arifmetikasy; 6174 (Kaprekar, iň köp 7 ädim, barladym); Collatz → entek **subut edilmedik**; √2 näme üçin drob däl  |
| **3. Şekil we giňişlik** (51–57)        | Näme üýtgemän galýar?            | π näme üçin hemişelik; φ we günebakar; islendik şekiliň göwrümi; V − E + F = 2; ýeke plitka "hat" (2023); Möbius                                               |
| **4. Üýtgeýiş** (26, 37, 42)            | Zatlar nähili üýtgeýär?          | Tizlik = ýapgytlyk; e we göterim; Furýe: ses we şekil; Kebelek effekti (logistik karta)                                                                        |
| **5. Sanamak we baglanyşyk** (05)       | Näçe usul, haýsy ýol?            | Kýonigsberg köprüleri; Iň gysga ýol; Karta reňklemek; Paskal üçburçlugy                                                                                        |
| **6. Tötänlik** (60, 62)                | Näçe ynamly?                     | Monti Holl (çalyşsaň 2/3); Doglan gün (23 adam, 50,7 %); Galton tagtasy; Býuffonyň ignesi → π                                                                  |
| **7. Wektorlar we simmetriýa** (15, 20) | Özgertmegiň düzgüni näme?        | Wektor: güýç we ýol; Matrisa = giňişligi öwürmek; Öz wektor; Oýulan nagyşlaryň simmetriýasy (haly)                                                             |
| **8. Kriptografiýa** (94)               | Matematika syry nähili saklaýar? | Häzirki 8 lab we Bitcoin hekaýasy                                                                                                                              |

Bu 7 täze bölümde 30 töweregi lab. Hemmesi birden edilmeýär.

### Başlamak: 2 lab, 1 ýadro

- **"Garşy mysal awçysy"** (Logika): L1 + L4. 3D gerek däl, çalt taýýar bolýar, ýadrony barlaýar.
- **"π näme üçin hemişelik?"** (Şekil): L1 + L2 + L3. Siziň esasy islegiňiz, agyr hasaplama hem bar.

Iki dürli labda işlän ýadro beýlekilere hem ýarar. Bir labda ýasalan ýadro şol laba uýgunlaşyp galýar.

## 4. Koduň häzirki ýagdaýy: düzetmeli ýerler

Kody okap tapdym:

1. `LabId` 8 atly berk sanaw. Täze lab = umumy kody üýtgetmek. → manifest reýestri.
2. `Checkpoint.prompt` ýönekeý tekst, terjime açary däl. → `Message` görnüşi.
3. `MiningEngine` diňe Bitcoin üçin. → umumy `ComputeEngine` porty, miner onuň bir ulanyjysy.
4. `ProgressRepository` diňe "gutaranlar sanawy". → wakalar žurnaly (5-nji bölüm).
5. ~~3 test ýykylýar~~ → düzedildi: Bitcoin Core-uň kody terjime faýlyndan sahnanyň maglumatyna geçirildi.

Täze domain modullary: `logic` (pikir aýtmalar, hakykat tablisasy, subut barlaýjy), `numbers`, `constants`, `geometry`, `linear`, `probability`, `graphs`. Hakykat BigInt ýa-da drob bilen; float diňe çyzmak üçin.

```ts
type ClaimStatus =
  | { kind: 'proved'; proof: ProofId; source: Source }
  | { kind: 'checked'; upTo: bigint } // subut DÄL
  | { kind: 'refuted'; counterexample: bigint } // garşy mysal tapyldy (#71-de goşuldy)
  | { kind: 'conjecture'; source: Source } // meselem Collatz
  | { kind: 'myth'; source: Source };
```

Testler: her modulda bellibir mysallar + tötänleýin barlag (häsiýet testi) + garaşsyz çeşme. Garaşsyz çeşme hökmünde SymPy: häzirki `ReferenceCrypto` usulynyň özi. SymPy diňe test maglumatyny döretmek üçin, saýta girmeýär.

## 5. Backend

### Karar: ilki ulanyjynyň enjamy, soň serwer

Häzir backend ýok (GitHub Pages). Lablaryň matematikasy brauzerde hasaplanýar we şeýle galmaly.

- **Näme üçin bolýar:** serwer ýykylsa-da sapak dowam edýär, çykdajy az, talybyň maglumaty enjamda galýar.
- **Näme üçin bolanok:** enjam çalşylsa ösüş ýitýär, mugallym synpy görmeýär. Diňe şu ikisi üçin serwer gerek.

**Türkmenistan üçin möhüm:** 2023-nji ýylyň barlagy 15,5 million domenden 122 000-den köpüsiniň petiklenendigini görkezdi; Tor Project tutuş IP aralyklarynyň petiklenýändigini ýazýar. GitHub Pages we Cloudflare sapak otagynda açylýarmy: **anyk däl, barlamaly**. Şonuň üçin:

- sahypa bir gezek açylandan soň internetsiz işlemeli (PWA);
- serwer kody adaty Web `Request/Response` bilen ýazylmaly, ýerli Node serwerine hem geçip bilmeli;
- mugallym bir arhiwi USB bilen göçürip, ýerli torda açyp bilmeli.

### Tapgyrlar

| Tapgyr | Näme                                                                                                                          | Serwer                 |
| ------ | ----------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| **B0** | PWA; IndexedDB-de wakalar žurnaly; ösüşi faýla çykarmak we geri almak                                                         | Ýok                    |
| **B1** | Synp otagy: mugallym kod berýär, talyp lakam bilen girýär, netijeler göni görünýär, atlary gizlemek, sapagyň ädimini saklamak | Hawa                   |
| **B2** | Hasap we enjamlaryň arasynda sinhron                                                                                          | Hawa, diňe isleg bolsa |

Wakalar žurnaly: `{id, learner, lab, step, answer, at}`, diňe goşulýar, üýtgedilmeýär. Iki enjamyň žurnalyny birleşdirmek aňsat: `id` boýunça goşmak. B1 we B2 şol bir žurnaly iberýär, şonuň üçin B0-da dogry goýmaly.

### B1 üçin saýlaw

|           | Cloudflare (Workers + D1 + Durable Objects)     | Supabase                                                        |
| --------- | ----------------------------------------------- | --------------------------------------------------------------- |
| Mugt çäk  | günde 100 000 sorag; her baza 500 MB, jemi 5 GB | 500 MB baza, 50 000 aýlyk ulanyjy, 2 taslama                    |
| Göni synp | Durable Object: her synpa bir otag              | Realtime taýýar                                                 |
| Howp      | Çäkden geçse, şol gün sorag ýalňyş berýär       | **1 hepde ulanylmasa taslama durýar**, dynç alyşda synp ýykylar |
| Göçmek    | Durable Object bölegini täzeden ýazmaly         | Postgres, öz serweriňe göçüp bolýar                             |

Teklip: **Cloudflare**, sebäbi dynç alyşdan soň özi işleýär. Ýöne ilki Türkmenistandan açylýandygyny barlamaly. Açylmasa: ýerli Node serweri.

### Howpsuzlyk we şahsy maglumat

- B1-de e-poçta, hakyky at, telefon ýok: diňe lakam we synp kody. Synp maglumaty 30 günden pozulýar (teklip edilýän san).
- Çagalaryň razylyk ýaşy ýurtdan ýurda üýtgeýär (GDPR 8-nji madda: 13–16). Hasap goşulmazdan (B2) öň aýratyn barlamaly.
- Jogaby serwer şol bir domain kody bilen gaýtadan barlaýar. Girýän maglumat häzirki `share/schema` ýaly shemadan geçýär. Synp koduny çaklamaga garşy sorag çägi.

## 6. Tertip

1. **Arassalamak:** 3 ýykylan testi düzetmek, Bitcoin 2-nji baby gutarmak ýa-da saklamak.
2. **Ýadro:** manifest reýestri, `Claim`, garşy mysal gözlegi, `ComputeEngine`. Häzirki 8 lab öňküsi ýaly işlemeli.
3. **"Garşy mysal awçysy" laby.**
4. **"π" laby**, subut gurujy we "şerti aýyr" bilen.
5. **B0.** Şol wagt GitHub Pages we Cloudflare Türkmenistandan barlanýar.
6. Bir mugallym we birnäçe talyp bilen synag. B1 diňe şondan soň.

Monorepo (`packages/domain`, `apps/web`, `apps/api`) diňe B1 başlanda: häzir bir programma bar, bölmek artykmaç iş.

Bar bolan issue-ler gaýtadan ulanylýar: #45 (gaýtalamak), #47 (sözlük), #48 (başlangyç/çuň), #57 (mugallym görnüşi).

## 7. Täze pikirler: dereje, teoriýa, lab gurluşy

Ulanyjynyň pikiri: matematikada derejeler bolsun; ilki teoriýa, teorema, kanun, formula, soň wizual düşündiriş; her bölümde birnäçe lab; fon tema görä üýtgesin.

| Pikir                    | Kemçiligi                                                                                                                      | Kämilleşen görnüşi                                                                                                                                         |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Derejeler                | "Matematikanyň derejesi" bir çyzyk däl: adam geometriýada güýçli, ähtimallykda täze bolup biler. Umumy dereje ony gulplaýar    | Dereje **her labyň içinde**: 1 Gör, 2 Düşün, 3 Subut et. Hiç haýsysy gulplanmaýar. Issue #48 şuňa giňelýär                                                 |
| Ilki teoriýa, soň wizual | Barlaglar tersini görkezýär: kynçylygy öňünden synap gören gowy öwrenýär (1-nji bölüm). 2–5-nji synpda welin teoriýa öňde gowy | Gysga sorag → synag → **teorema we formula** → wizual şol formulanyň özi bilen hereket edýär. "Teoriýa" bölümi islendik wagt açyk: isleýän şondan başlaýar |
| Teorema, kanun, formula  | Bular deň zat däl: teorema subut edilýär, fizika kanuny tejribä daýanýar, formula diňe ýazgy                                   | Her tassyklamanyň görnüşi we hakykat belgisi (L4) bolýar: aksioma, kesgitleme, teorema, çaklama                                                            |
| Her bölümde birnäçe lab  | Birden 30 lab açylsa, hersi ýarym taýýar bolýar, bölümler boş görünýär                                                         | Her bölüm 3 labdan başlaýar: **giriş, esasy, çuň**. Taýýar bolmadyk bölüm görkezilmeýär                                                                    |
| Fon tema görä            | Hereketli fon formuladan ünsi sowup biler, her laba aýratyn fon bolsa saýt dargaýar                                            | Her bölüme bir reňk we bir asuda şekil, lab içinde fon ýuwaş. Dizaýn tapgyrynda edilýär                                                                    |

### Bir labyň gurluşy

| Ädim          | Ekranda                                              | "π näme üçin hemişelik?" mysaly                                    |
| ------------- | ---------------------------------------------------- | ------------------------------------------------------------------ |
| 1. Sorag      | Bir sözlem, bir çaklama                              | Tegelek 10 esse ulalsa, töwerek/diametr gatnaşygy üýtgeýärmi?      |
| 2. Synap gör  | Şekili eliň bilen üýtgedýärsiň, san göni hasaplanýar | Tegelegi süýndürýärsiň, gatnaşyk ýerinde durýar                    |
| 3. Bozup gör  | Garşy mysal gözleýärsiň                              | Kwadratda 4, ellipsde bolsa süýnmegine görä üýtgeýär               |
| 4. Teorema    | Takyk söz, formula, hakykat belgisi, çeşme           | C = πd; meňzeş şekillerde uzynlyklar deň gezek ulalýar             |
| 5. Subut      | Ädimleri düzýärsiň (L2)                              | Meňzeşlik → köpburçluklar → çäk                                    |
| 6. Şerti aýyr | Bir şerti öçürýärsiň (L3)                            | Tekizligi sfera bilen çalyşsaň, gatnaşyk tegelegiň ululygyna bagly |

- **Näme üçin bolýar:** ähli lab bir tertipde, öwrenen adam täze labda ýolunu ýitirmeýär; kod hem bir çarçuwany gaýtadan ulanýar.
- **Näme üçin bolanok:** her temada gowy garşy mysal ýa-da aýyrmaly şert ýok. Şonuň üçin 3-nji we 6-njy ädim hökmany däl, 1, 2 we 4 hökmany.

## Çeşmeler

- Sinha & Kapur (2021), DOI 10.3102/00346543211019105
- Rittle-Johnson, Loehr & Durkin (2017): https://link.springer.com/article/10.1007/s11858-017-0834-z
- MSC2020: https://en.wikipedia.org/wiki/Mathematics_Subject_Classification
- MAA CUPM 2015 (subut her ýyl çuňlaşmaly): https://maa.org/resource/cupm-guide/
- Natural Number Game: https://github.com/hhu-adam/NNG4 ; lean4game: https://github.com/leanprover-community/lean4game
- Desmos mugallym paneli: https://blog.desmos.com/articles/anonymize-the-dashboard/
- "hat" plitkasy: https://arxiv.org/abs/2303.10798 ; "spectre": https://arxiv.org/abs/2305.17743
- Türkmenistan barlagy (WWW 2023): https://arxiv.org/abs/2304.04835
- Tor Project: https://blog.torproject.org/Corruption-Control-Turkmenistan-internet-censorship-business
- Cloudflare: https://developers.cloudflare.com/workers/platform/limits , https://developers.cloudflare.com/d1/platform/limits
- Supabase: https://supabase.com/pricing , https://supabase.com/kb/faqs/platform/free-project-pausing
- Local-first (2019): https://www.inkandswitch.com/local-first/
- Çagalar we razylyk: https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/children-and-the-uk-gdpr/what-are-the-rules-about-an-iss-and-consent
