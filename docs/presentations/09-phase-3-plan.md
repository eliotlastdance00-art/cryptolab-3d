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

# 09. 3-nji tapgyryň meýilnamasy

## Sekiz laboratoriýadan bir teňňäniň syýahatyna

CryptoLab 3D · ösen web

---

## Häzirki ýagdaý

- **8 laboratoriýa** işleýär: modul arifmetika → SHA-256 → Merkle → elliptik egriler → PoW → konsensus → nol bilim → gözenekler.
- 394 test, coverage 99.5%, CI/CD, GitHub Pages.
- Ýöne bu **matematika laboratoriýasy**. Ulanyjy entek hakyky teňňäniň nähili döreýändigini, saklanýandygyny we geçirilýändigini görenok.

**Maksat:** hakyky Bitcoin-y baýtma-baýt, brauzerde, 3D-de görkezmek.

---

## Barlag: 5 ugur

| Ugur                         | Netije                                        |
| ---------------------------- | --------------------------------------------- |
| Iň gowy okuw gurallary       | «oýlap tap, soň döw», hakyky baýtlar          |
| Açarlar, salgylar, gapjyklar | BIP32/39/84/86, Base58, Bech32/Bech32m        |
| Geleşikler we mempool        | UTXO, Script, sighash, töleg, cluster mempool |
| Bloklar, mining, emissiýa    | 80 baýtlyk sözbaşy, nBits, ýarpa bölünme      |
| Ethereum we Lightning        | hasap modeli, gas, kanallar, HTLC             |

Resmi test wektorlary kitaphanalar bilen gaýtadan hasaplanyp barlandy.

---

## Okuw ylmy näme diýýär?

- Goldaw goşulan simulýasiýa (ädimme-ädim, çaklap-gör, meseleler) şol simulýasiýanyň özünden gowy: **g = 0.41**.
- Diňe «simulýasiýa bar ýa-da ýok»: kiçi täsir, **g = 0.26**.
- Özüňi synamak gaýtadan okamakdan gowy: **g ≈ 0.50**.

**Netije:** ilki täze oýunlar däl-de, **goldaw gatlagy**: debugger, çaklap-gör, synaglar.

---

## Teňňäniň syýahaty

```
mining → açar/salgy → geleşik → mempool → blok → zynjyr
```

| Täze laboratoriýa        | Näme görkezýär                                           |
| ------------------------ | -------------------------------------------------------- |
| 9. Açarlar we salgylar   | k → K → HASH160 → 1… / 3… / bc1q… / bc1p…                |
| 10. Hakyky mining        | genezis bloguny brauzerde gaýtadan hashlamak, Web Worker |
| 11. Emissiýa we kynlyk   | 50 → 25 → … BTC, 20 999 999.9769 BTC, 2016 blok          |
| 12. HD gapjyk            | 12 söz → seed → açar agajy 3D-de                         |
| 13. Geleşik gurujy       | UTXO, gol, töleg, vbyte                                  |
| 14–15. Zynjyr we mempool | blok gözlegçisi, töleg bazary                            |

---

## Platforma

- **Ädimme-ädim debugger:** SHA-256 tapgyrlary, k·G, Script.
- **Çaklap-gör:** «indiki näme bolar?», soň jogap açylýar.
- **Synaglar we aralykly gaýtalama** (localStorage).
- **Iki dil:** türkmen / iňlis, sözlük (hover kartlar).
- **Täze başlaýan / hünärmen** görnüşi, elýeterlilik, URL arkaly paýlaşmak.
- **«Bitcoin-y oýlap tap»** gezelenji: 8 laboratoriýany bir hekaýa bilen birleşdirýär.

---

## Arhitektura

- Algoritmler `domain`-da elde ýazylýar, debugger üçin yz berýär.
- noble/scure diňe **synag oraklary**.
- Resmi wektorlar `tests/fixtures/` içinde.
- Statik hosting, backend ýok. Göni maglumat diňe islege görä, oflaýn nusga bilen.

---

## Düzedişler: köp ýerde ýalňyş ýazylýar

- 21 million däl: **20 999 999.9769 BTC**.
- PoW: «N nol» däl, **hash ≤ target**.
- Kynlyk 2016 däl, **2015** aralyk boýunça hasaplanýar (timewarp).
- BIP39-da türkmen söz sanawy ýok.
- Core 31: **cluster mempool**, köne RBF düzgünleri ýok.

---

## Sprintler

| Sprint | Mazmun                                                            |
| ------ | ----------------------------------------------------------------- |
| A      | test wektorlary, debugger, çaklap-gör, baýt inspektory, i18n, URL |
| B      | açarlar/salgylar, hakyky mining, emissiýa                         |
| C      | HD gapjyk, geleşik, Script, sözlük, elýeterlilik                  |
| D      | zynjyr, mempool, gezelenç, synaglar                               |
| E      | Ethereum, Lightning, WebGPU, P2P, mugallym režimi                 |

26 issue · milestone **Phase 3 — Advanced web** · APK → 4-nji tapgyr.

---

# Sag boluň!

Indiki: **Sprint A**, binýat.

Soraglar?
