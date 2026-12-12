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

# 01. Modul arifmetika

## Kriptografiýanyň "sagady"

CryptoLab 3D · 1-nji laboratoriýa

---

## Näme?

`a mod n` diýmek: **a-ny n-e bölende galýan galyndy**.

```
17 mod 12 = 5      çünki 17 = 1 · 12 + 5
-3 mod 12 = 9      çünki -3 = (-1) · 12 + 9
```

Gündelik mysal: sagat. 17:00 bolsa, sagadyň diline seredeniňde **5**.

---

## Näme üçin blokçeýne gerek?

| Ulgam                                 | Modul arifmetika näme üçin?   |
| ------------------------------------- | ----------------------------- |
| **ECDSA** (Bitcoin, Ethereum gollary) | elliptik egri `mod p` boýunça |
| **RSA**                               | `mᵉ mod n` bilen şifrlemek    |
| **Diffie–Hellman**                    | `gᵃ mod p` bilen açar alyşmak |
| **SHA-256**                           | goşmak `mod 2³²` boýunça      |

> Sanlar halka "dolanyp" gelýär, şonuň üçin netijeden yza gaýdyp, başlangyç sany tapmak **kyn**.

---

## 3D: spiral we halka

- Bitin sanlar halkanyň daşyndan aýlanýan **spiral** bolup ýokary galýar.
- Spiraldaky her nokat aşakdaky halka **proýeksiýa** edilýär. Netijede düşýän ýer `a mod n`.
- Doly aýlawlaryň sany bölündi `q`, halkadaky ýer bolsa galyndy `r`.

**Bir sözlemde:** `mod n`, sonsuz san göni çyzygyny n uzynlykdaky halka saramakdyr.

---

## Modul derejä götermek: `bᵉ mod n`

Ýönekeý usul `e − 1` köpeltme talap edýär, ýagny e = 1 000 000 bolsa **999 999** köpeltme.

**Square-and-multiply** algoritmi: `e` ikilikde ýazylýar, soň her bit üçin:

1. **kwadrata göter**;
2. bit = 1 bolsa, **b-ä köpelt**.

```
3¹³ mod 7,  13 = 1101₂
1 → 3 → 2 → 6 → 1 → 1 → 3      ⇒  3
```

e = 1 000 000 üçin **40-dan az** köpeltme gerek. RSA we ECDSA şonuň üçin amaly taýdan mümkin.

---

## Ters element: `a⁻¹ mod n`

`a · a⁻¹ ≡ 1 (mod n)`. Ters element diňe **EUBB(a, n) = 1** bolanda bar.

- **Ýewklidiň giňeldilen algoritmi** ters elementi tapýar.
- `n` ýönekeý san bolsa, 0-dan başga her sanyň tersi bar. Muňa **meýdan** diýilýär, elliptik egriler şonuň üstünde gurulýar.
- Tersi bar bolan sanlaryň mukdary **Eýleriň φ(n)** funksiýasy.

3D-de ters jübütler **arka** bilen birikdirilýär, tersi ýok sanlar bolsa **çal** reňkde görkezilýär.

---

## Arhitektura: bu laboratoriýa nähili gurlan?

```
domain/modular        mod, modPowTrace, extendedGcd, modInverse   (bigint, arassa)
application/modular   exploreReduction, explorePower, exploreInverses  (barlag + görnüş)
presentation          ModularArithmeticLab + ClockScene (React Three Fiber)
```

- Domain `bigint` ulanýar: 2¹²⁷ − 1 ýaly uly ýönekeý sanlar bilen hem test edildi.
- Domain we application gatlaklarynyň coverage-i **100%**. Mysal testler: `a · a⁻¹ ≡ 1` n ≤ 60 üçin, Fermanyň kiçi teoremasy.

---

## Demo

1. `a mod n`: `a = 40`, `n = 12` giriziň. Spiral 3 gezek aýlanyp, **4**-de saklanýar.
2. `bᵉ mod n`: `3¹³ mod 12` hasaplaň we her ädimi "Indiki" düwmesi bilen geçiň.
3. `a⁻¹ mod n`: `n = 12` bilen `n = 13` deňeşdiriň. Ýönekeý san bolanda hemme sanyň tersi bar.

🔗 eliotlastdance00-art.github.io/cryptolab-3d/#/lab/modular-arithmetic

---

# Sag boluň!

**Indiki laboratoriýa:** SHA-256 we lawina effekti.

Soraglar?
