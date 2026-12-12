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

# 05. Proof-of-Work

## Mining lotereýa: hash piramidasy

CryptoLab 3D · 5-nji laboratoriýa

---

## Mesele: kim indiki blogy ýazýar?

- Merkezsiz ulgamda hemme kişi blok teklip edip bilýär.
- Ses bermek bolmaýar, sebäbi bir adam müň sany ýasama hasap döredip biler (**Sybil hüjümi**).
- Çözgüt: ses **hasaplaýyş güýjüne** bagly bolsun. Blok goşmak üçin hakyky iş etmeli.
- Bu işi etmek **kyn**, emma barlamak **aňsat** bolmaly.

---

## Bulmaça

```
SHA-256( blok ‖ nonce )  <  nyşana
```

- Hash-yň başynda azyndan **k sany nol bit** bolmaly.
- SHA-256 tötänleýin ýaly işleýär (2-nji laboratoriýa), şonuň üçin nonce-y saýlamagyň akylly ýoly ýok: **diňe synap görmeli**.
- Bir synanyşykda üstünlik ähtimallygy: `p = 2⁻ᵏ`.
- Barlamak: **bir** hash. Tapmak: ortaça **2ᵏ** hash.

---

## Geometrik paýlanyş

| Formula                                  | Manysy                                 |
| ---------------------------------------- | -------------------------------------- |
| `P(N = n) = (1 − p)ⁿ⁻¹ · p`              | n-nji synanyşykda ilkinji gezek tapmak |
| `E[N] = 1/p = 2ᵏ`                        | ortaça synanyşyk sany                  |
| `P(N ≤ 2ᵏ) ≈ 1 − 1/e ≈ 63%`              | garaşylýan sanda tapmak                |
| `n₉₉ = ⌈ln 0.01 / ln(1 − p)⌉ ≈ 4.6 · 2ᵏ` | 99% ynam üçin                          |

**Ýatsyz (memoryless):** 1 million synanyşykdan soň hem galan garaşmak şol bir. Bitcoin-da bloklaryň arasyndaky wagt **eksponensial** paýlanýar.

---

## Hash piramidasy (3D)

![w:620](../images/lab-05-mining.png)

- Her nokat bir synanyşyk. Basgançak = hash-yň başyndaky nol bitleriň sany.
- Her basgançakda öňküsinden **iki esse az** nokat bar: `P(z ≥ j) = 2⁻ʲ`.
- Ýokardaky ýalpyldaýan halka nyşana. Oňa ýetmek lotereýada utmak ýalydyr.

---

## Zynjyr: näme üçin taryhy üýtgetmek kyn?

![w:620](../images/lab-05-chain.png)

- Her blok `prevHash`-y saklaýar we 12 bitlik PoW talap edýär.
- 2-nji blogy üýtgediň: onuň PoW-y döwülýär, 3-nji blogyň baglanyşygy hem döwülýär.
- Hüjümçi **ähli soňky bloklary** gaýtadan mine etmeli, özem dogruçyl ulgamdan çalt (→ 6-njy laboratoriýa: 51% hüjüm).

---

## Synag: nazaryýet bilen deňeşdirme

![w:560](../images/lab-05-probability.png)

- 300 blok mine edilýär, her biriniň synanyşyk sany ýazylýar.
- Histogramma geometrik egrä gabat gelýär; ortaça ≈ 2ᵏ.
- Synag **seed** bilen gaýtalanýar, şonuň üçin testler hem durnukly.

---

## Dogrulygy nähili barladyk?

- `hashWithNonce` netijesi Node `crypto` SHA-256 bilen gabat gelýär.
- `leadingZeroBits`: 0x00, 0x01, 0x80 we ş.m. çäk ýagdaýlary.
- Empiriki ortaça: 6 bit üçin ≈ 64 (nazaryýet).
- SHA-256 çalt ýoly: mining üçin aralyk ýagdaýlar ýazylmaýar. Netije trace wersiýasy bilen gabat gelýär.
- Mining kadr boýunça bölünýär (~12 ms), UI doňmaýar. Tizlik takmynan 90 000 H/s.

---

## Arhitektura

```
domain/pow        leadingZeroBits, hashWithNonce, mine, geometricPmf,
                  successWithin, expectedAttempts               (arassa)
application       exploreDifficulty, startMining/continueMining,
                  buildChain/validateChain/remineBlock, runExperiment
presentation      PowLab (3 režim), HashPyramidScene, ChainScene,
                  HistogramChart
```

Gaýtadan ulanylanlar: `sha256` (2-nji laboratoriýa), `bytesEqual` / `concatBytes`.

---

## Demo

1. **Mining:** kynlyk 18 → ▶. Nokatlar piramida bolup ýygnanýar; tapylan hash-yň başynda `0000…` bar.
2. Kynlygy 1 bit artdyryň: ortaça iş **iki esse** köpelýär.
3. **Zynjyr:** 2-nji blogy üýtgediň → 2 blok döwük. Gaýtadan mine ediň: diňe 1 blok galýar.
4. **Ähtimallyk:** 300 blok → histogramma geometrik egrä gabat gelýär.

🔗 eliotlastdance00-art.github.io/cryptolab-3d/#/lab/proof-of-work

---

# Sag boluň!

**2-nji tapgyr başlandy** · Indiki: 51% hüjüm we konsensus (oýunlar nazaryýeti).

Soraglar?
