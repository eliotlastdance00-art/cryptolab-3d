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

# 10. Resmi test wektorlary we oracle

## P3-01 · Sprint A-nyň binýady

---

## Näme üçin?

- 3-nji tapgyryň laboratoriýalary **hakyky** Bitcoin maglumatlaryny görkezer: açarlar, adresler, HD gapjyk, blok sözbaşy
- Okuwçy bir harp ýalňyş adres görse, ynam ýitýär
- Şonuň üçin her san **resmi spesifikasiýa** bilen barlanýar: BIP, EIP, zynjyr maglumaty

---

## Fixture formaty

```json
{ "source": "https://github.com/bitcoin/bips/…",
  "verified": "spec",
  "vectors": [ … ] }
```

| `verified`   | Manysy                           | Gaty barlag?  |
| ------------ | -------------------------------- | ------------- |
| `spec`       | resmi spesifikasiýadan göçürilen | hawa (gold)   |
| `computed`   | biziň gurallarymyz hasaplady     | diňe ylalaşyk |
| `superseded` | köne (BIP173 v1+ → BIP350)       | ýok           |

---

## 12 fixture, 179 test

| Fixture         | Mazmuny                                |
| --------------- | -------------------------------------- |
| bip340 / bip341 | Schnorr (19 setir), Taproot tweak      |
| bip39 / bip32   | Trezor 24 wektor, TV1 zynjyry          |
| bip84 / bip86   | `abandon … about` → bc1q / bc1p        |
| bip173 / bip350 | Bech32 / Bech32m dogry we ýalňyş       |
| keys            | 1-nji açar: P2PKH, WIF, P2WPKH, ETH    |
| blocks          | Genesis + 979845: SHA-256d = blok hash |
| eip55 / keccak  | Ethereum checksum, Keccak ≠ SHA3       |

---

## Arhitektura

```
domain  ── diňe otnositel importlar (ESLint + arhitektura testi)
   ▲
application/ports/ReferenceCrypto   ← port (interfeýs)
   ▲
infrastructure/reference/
   NobleReferenceCrypto   ← noble/scure adapter
   loadReferenceCrypto    ← lazy import (aýry chunk)
```

- Domain kody ädim-ädim, öz ýazgymyz — kitaphanalar diňe **ikinji pikir**
- Kitaphanalar başlangyç bundle-a girmeýär

---

## Iki test toplumy

1. **Oracle**: adapter ähli resmi wektorlary gaýtalap bilýär
2. **Cross-check**: biziň domain SHA-256 we secp256k1 kodymyz
   - genesis blok hash-yny tapýar
   - BIP32 / BIP340 açyk açarlaryny tapýar
   - oracle bilen ylalaşýar

Bir harpy üýtgetseň → test şol pursat ýykylýar

---

## Indiki ädim

- **#33** ädim-ädim (step-through) motor
- **#34** çaklap-soňra-gör barlag nokatlary
- Galan fixture-lar (BIP143, tx, EIP-155, BOLT) öz laboratoriýalary bilen gelýär
