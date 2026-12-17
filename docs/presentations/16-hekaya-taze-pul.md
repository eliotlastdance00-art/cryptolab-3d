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

# 15. Iki dil: türkmen we iňlis

# 16. Hekaýa, 2-nji bap: täze pul

## Täze bitcoin nireden gelýär we ony kim barlaýar? (#68)

---

## Näme üçin bu bap?

1-nji bapdan soň okuwçylarda iki sorag galdy:

- Gazet sözbaşysy 50 BTC-ni döretdimi?
- Serwer ýok bolsa, kim karar berýär?

Bap iki soraga hakyky düzgün bilen jogap berýär: Bitcoin Core-uň `GetBlockSubsidy` we `bad-cb-amount` barlagy.

---

## Bäş sahna

| Sahna       | Okuwçy näme edýär                       | Näme öwrenýär                             |
| ----------- | --------------------------------------- | ----------------------------------------- |
| Pul nireden | Puly haýsy bölek döredendigini saýlaýar | Diňe coinbase-iň çykyşy; sözbaşy bellik   |
| Düzgün      | Halving eýýamyny süýşürýär              | Her 210 000 blokda sylag iki esse azalýar |
| Aldaw       | Özüne artyk pul ýazýar                  | Bir satoşi artyk bolsa-da ret edilýär     |
| Serwer ýok  | Node-lary öçürýär                       | Blok başga ýoldan ýaýraýar                |
| Gaýtala     | Üç soraga jogap berýär                  | Ýatdan çykaryp aýtmak                     |

---

## Matematika: jemi näçe bitcoin?

```
sylag(b) = 50 BTC >> ⌊b / 210 000⌋
jemi     = Σ 210 000 · sylag = 20 999 999,9769 BTC
```

- San göçürilen däl, düzgünden **hasaplanýar**
- 21 milliondan az, sebäbi bitin san bölünende galyndy taşlanýar

---

## Arhitektura

```
domain        bytes/transaction · consensus/subsidy · network/relay
application   story/chapter (umumy) · story/newCoins · story/newCoinsCode
presentation  StoryShell (iki babyň umumy çarçuwasy) · NewCoinsStory · 3D sahnalar
```

- Pul mukdary `BigInt` satoşide: bölek sanyň ýalňyşlygy ýok
- 16 node diňe **mysal**: hakyky sany üýtgeýär, şonuň üçin aýdylmaýar

---

## Iki düzediş

**Kod terjime faýlyndan çykdy.** C++ koduň `{ }` ýaýlaryny terjime parseri parametr diýip okaýardy we «Kod» gatlagy ýykylýardy. Indi kod sahnanyň maglumatynda.

**Kamera ekrana uýgunlaşýar.** Her sahna öz ölçegini aýdýar, `fitDistance` ony paneliň we wagt çyzgysynyň arasyndaky açyk ýere sygdyrýar.

- **Näme üçin bolýar?** Bir formula ähli ekrana ýarar
- **Näme üçin bolanok?** Örän dar ekranda şekil kiçelýär; şonuň üçin iki guty telefonda üsti-üstüne goýulýar

---

## Testler

- Domain: hakyky genesis tranzaksiýasy, halving çäkleri, blok ýaýraýşy
- Komponent: bäş sahnanyň hersi, ýaýly kod, ret edilen blogyň hakyky ýalňyşlyk teksti
- E2E: 320 px ekran, 3D bellikler 1440 / 900 / 390 px-de açyk ýerde

---

## Çeşmeler

- Whitepaper, 5-nji we 6-njy bölüm: https://bitcoin.org/bitcoin.pdf
- Bitcoin Core `validation.cpp`: https://github.com/bitcoin/bitcoin/blob/master/src/validation.cpp
- Indiki: 3-nji bap, ilkinji töleg (#69)
