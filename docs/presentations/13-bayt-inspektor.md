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

# 13. Baýt inspektory

## P3-04 · Her baýtyň manysy, 3D bilen baglanyşykly

---

## Näme üçin?

- Bitcoin-de hemme zat **baýtlar**: blok sözbaşysy, geleşik, adres
- Okuwçy hex setirini görýär, ýöne haýsy bölegiň näme aňladýandygyny bilmeýär
- Inspektor her meýdany reňk, **nomer** we **nagyş** bilen bölýär: reňk tapawudyny görmeýänler üçin hem düşnükli

---

## Blok sözbaşysy: 80 baýt

| #   | Meýdan     | Baýt  | Kodlama        | Genesis                              |
| --- | ---------- | ----- | -------------- | ------------------------------------ |
| 1   | Wersiýa    | 0–3   | uint LE        | `01000000` = 1                       |
| 2   | Öňki hash  | 4–35  | hash (tersine) | ähli nol                             |
| 3   | Merkle kök | 36–67 | hash (tersine) | `3ba3…5e4a` ↔ `4a5e…a33b`            |
| 4   | Wagt       | 68–71 | uint LE        | `29ab5f49` = 2009-01-03 18:15:05 UTC |
| 5   | nBits      | 72–75 | compact LE     | `ffff001d` = 0x1d00ffff              |
| 6   | Nonce      | 76–79 | uint LE        | `1dac2b7c` = 2 083 236 893           |

---

## Içki tertip ↔ explorer tertibi

- Hash-lar ýatda **little-endian** saklanýar
- Explorer-ler (mempool.space we ş.m.) olary **tersine** görkezýär
- Bir düwme bilen iki görnüşiň arasynda geçip bolýar: `3ba3edfd…` ↔ `4a5e1e4b…`

---

## Interaktiwlik

- Baýtlaryň üstüne bar → 3D sahnada şol meýdan öňe çykýar
- 3D kublaryň üstüne bar → inspektorda şol meýdan bellenýär
- Hex-i üýtget → hash täzeden hasaplanýar: nonce üýtgese **✗ hash > target**
- "Hex göçür" düwmesi; 320 px ekranda hem sygýar

---

## Arhitektura

```
domain/bytes     ByteField, decodeFields, readVarInt, BLOCK_HEADER_FIELDS
application      inspectHeader(hex) → meýdanlar + manysy (türkmençe)
presentation     ByteInspector (umumy), HeaderScene (3D), fieldColors
```

- `ByteInspector` diňe `fields` kabul edýär: geleşik (#40) we Script (#41) üçin hem ulanylar
- DER we Script kodlamalary şol laboratoriýalar bilen goşular
