# 3-nji tapgyr: ösen web laboratoriýasy

> Epik: #31 · Milestone: **Phase 3 — Advanced web** · Doly barlag: [research/phase-3-research.md](research/phase-3-research.md)

APK (#11) indi **4-nji tapgyr**. Ilki web-i iň güýçli derejä ýetirýäris.

## Näme üçin? Barlagyň esasy netijeleri

1. **Goldaw goşulan simulýasiýa has gowy öwredýär.** Çaklap-gör soraglary, ädimme-ädim görkeziş we meseleler goşulan simulýasiýa şol bir simulýasiýadan ep-esli gowy netije berýär (g = 0.41). Diňe «simulýasiýa bar ýa-da ýok» tapawudy bolsa kiçi (g = 0.26). Şonuň üçin täze erkin oýunlardan öň **goldaw gatlagy** gurulýar.
2. **Özüňi synamak gaýtadan okamakdan gowy** (g ≈ 0.50). Şonuň üçin synaglar we aralykly gaýtalama goşulýar.
3. **Iň gowy gurallar** (Brownworth demo, 3Blue1Brown, learnmeabitcoin, mempool.space) bir ýoly ulanýar: «oýlap tap, soň döw», hakyky baýtlary görkez. Hiç biri muny 3D, hakyky baha bermek we türkmen dili bilen birleşdirmeýär. CryptoLab-yň orny şu.
4. **Hemme zat brauzerde işläp bilýär.** noble/scure kitaphanalary (audit edilen, garaşlylyksyz) secp256k1, Schnorr, SHA-256, RIPEMD-160, Keccak, BIP32/39, Bech32 we Taproot-y öz içine alýar. mempool.space API-si `Access-Control-Allow-Origin: *` iberýär, şonuň üçin göni maglumat hem goşmak bolar, ýöne oflaýn nusga hökman bolmaly.

## Bir teňňäniň syýahaty

Täze laboratoriýalar bir teňňäni başdan ahyryna çenli yzarlaýar:

```
mining (blok sözbaşysy, coinbase) → açar we salgy (gapjyk) → geleşik (gol, Script)
  → mempool (töleg bazary) → blok (tassyklama) → zynjyr (reorg, 51%)
```

## Arhitektura düzgünleri

- Algoritmler `src/domain`-da **elde ýazylýar**, şonuň üçin ädimme-ädim debugger üçin yz (trace) berip bilýär.
- noble/scure diňe **synag oraklary** (devDependencies) we port arkaly ýüklenýän «hakyky amala aşyryş» hökmünde ulanylýar.
- Resmi test wektorlary `tests/fixtures/` içinde çeşme salgysy bilen saklanýar. Coverage 90%-den pes bolmaly däl.
- Hosting statik bolup galýar (GitHub Pages). Backend ýok.

## Sprintler

### Sprint A — binýat

Synag wektorlary, ädimme-ädim debugger, çaklap-gör barlaglary, baýt inspektory, iki dil, URL ýagdaýy.

| Issue | Ady                                                     | Ileri tutma |
| ----- | ------------------------------------------------------- | ----------- |
| #32   | Test-vector fixtures and reference-crypto oracle        | P0          |
| #33   | Generic step-through debugger engine                    | P0          |
| #34   | Predict-then-reveal checkpoints and challenge framework | P0          |
| #35   | Byte inspector component                                | P0          |
| #46   | English/Turkmen i18n framework                          | P1          |
| #50   | Shareable URL state                                     | P1          |

### Sprint B — teňňe nädip döreýär

Açarlar we salgylar, hakyky blok sözbaşysyny mining etmek, emissiýa we kynlyk.

| Issue | Ady                                                        | Ileri tutma |
| ----- | ---------------------------------------------------------- | ----------- |
| #36   | Lab 9: Keys and addresses                                  | P0          |
| #37   | Lab 10: Real block-header miner with Web Workers           | P0          |
| #38   | Lab 11: Coin issuance, halving and difficulty retarget     | P0          |
| #54   | Existing-lab upgrades: toy vs real and break-it challenges | P2          |

### Sprint C — gapjyk we geleşik

HD gapjyk (BIP39/32), geleşik gurujy, Script debugger, sözlük, elýeterlilik.

| Issue | Ady                                                   | Ileri tutma |
| ----- | ----------------------------------------------------- | ----------- |
| #39   | Lab 12: HD wallet — BIP39 mnemonic → BIP32 tree in 3D | P1          |
| #40   | Lab 13: Transaction builder and sighash               | P1          |
| #41   | Script debugger (stack machine)                       | P1          |
| #47   | Turkmen glossary with hover cards                     | P1          |
| #49   | Accessibility pass for 3D scenes                      | P1          |

### Sprint D — ulgam we öwrediş

Simulirlenen zynjyr, mempool we töleg bazary, «Bitcoin-y oýlap tap» gezelenji, synaglar, täze başlaýan/hünärmen.

| Issue | Ady                                        | Ileri tutma |
| ----- | ------------------------------------------ | ----------- |
| #42   | Lab 14: Simulated chain and block explorer | P1          |
| #43   | Lab 15: Mempool and fee market             | P1          |
| #44   | Guided tour "Invent Bitcoin"               | P1          |
| #45   | Quizzes and spaced repetition              | P1          |
| #48   | Beginner/Expert toggle                     | P1          |

### Sprint E — giňeltmeler (P2)

Göni ulgam maglumatlary, Ethereum, Lightning, WebGPU, P2P ulgamy, mugallym režimi.

| Issue | Ady                                         | Ileri tutma |
| ----- | ------------------------------------------- | ----------- |
| #51   | Live network mode with offline fallback     | P2          |
| #52   | Lab 16: Ethereum account model and gas      | P2          |
| #53   | Lab 17: Lightning channels and HTLC routing | P2          |
| #55   | WebGPU miner backend                        | P2          |
| #56   | In-browser P2P network sandbox              | P2          |
| #57   | Teacher mode and printable worksheets       | P2          |

## Barlagda tapylan düzedişler

- 1 belgili gizlin açar üçin `1BgGZ9tcN4rm9KBzDn7KprQz87SZ26SAMH` **gysylan** (compressed), `1EHNa6Q4Jz2uvNExL497mE43ikXhwF6kZm` bolsa **gysylmadyk** açaryň salgysy.
- BIP39-da türkmen ýa-da türk söz sanawy ýok. Gapjyk laboratoriýasy iňlis sözlerini türkmençe düşündiriş bilen görkezer.
- PoW şerti «N sany nol» däl-de, `hash ≤ target` (nBits-den alnan).
- Iň köp emissiýa 21 000 000 däl, **20 999 999.9769 BTC**.
- Kynlyk 2016 däl-de, **2015** aralyk boýunça hasaplanýar. Bu ýalňyşlyk timewarp hüjümine ýol açýar.
- Bitcoin Core 31 (2026) **cluster mempool**-y getirdi: köp okuw materialynda ýazylan köne RBF düzgünleri indi işlemeýär.
- Ethereum Keccak-256 ulanýar, NIST SHA3-256 däl.

## Her laboratoriýa üçin kabul ediş şertleri

- Resmi wektorlar bilen unit testler, coverage ≥ 90%.
- Domain arassa, use case-ler `Result` gaýtarýar.
- E2E test, 3D sahna, mobil enjamlarda işlemeli.
- Türkmen prezentasiýasy we README-de täzelenme.
