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

# 02. SHA-256 we lawina effekti

## Bir harp, 128 bit

CryptoLab 3D · 2-nji laboratoriýa

---

## Hash funksiýasy näme?

Islendik uzynlykdaky habar **256 bitlik** "barmak yzyna" öwrülýär.

```
SHA-256("abc") = ba7816bf 8f01cfea 414140de 5dae2223
                 b00361a3 96177a9c b410ff61 f20015ad
```

Gowy hash funksiýasynyň üç häsiýeti bolmaly:

1. **Bir taraply:** hash-dan habary tapyp bolmaýar.
2. **Çaknyşyksyz:** şol bir hash-ly iki habar tapyp bolmaýar.
3. **Lawina effekti:** bir bit üýtgese, netijäniň takmynan **ýarysy** üýtgeýär.

---

## Blokçeýnde näme üçin gerek?

| Ýer              | SHA-256-nyň roly                                  |
| ---------------- | ------------------------------------------------- |
| **Blok zynjyry** | her blok öňkiniň hash-yny saklaýar                |
| **Mining (PoW)** | `SHA-256(blok) < maksat` bolýança nonce gözlenýär |
| **Merkle agajy** | geleşikler hash-lar arkaly jemlenýär              |
| **Adresler**     | açyk açaryň hash-y                                |

> Lawina effekti sebäpli köne bloky üýtgetmek bilen soňky hash-laryň **hemmesi** döwülýär.

---

## SHA-256 içinde näme bolýar?

1. **Padding:** habaryň yzyna `1`, nollar we 64 bitlik uzynlyk goşulýar. Netijede uzynlyk 512 bitiň kratnysy bolýar.
2. **Message schedule:** her blokdan 64 söz `W₀…W₆₃` alynýar.
3. **64 raund:** 8 sany 32 bitlik söz (`a…h`) aýlanýar:
   - `Σ₀, Σ₁`: bitleri aýlamak (rotate) we XOR;
   - `Ch, Maj`: bit boýunça saýlamak we köplük ses berişligi;
   - goşmak `mod 2³²`, ýagny 1-nji laboratoriýadaky modul arifmetika.
4. **Feed-forward:** netije başlangyç ýagdaýa goşulýar.

---

## 3D: 256 bit gözenegi

- 16×16 gözenekde her **sütün bir bit**: beýik sütün 1, pes sütün 0.
- **Mämişi** reňkli bitler B habaryndan tapawutly.
- Her hatar jübüti bir söz: `a, b, …, h`.
- Raund slaýderi: 0-njy raunddan netijä çenli ýagdaýy yzarlap bolýar.

**Görýän zadyňyz:** 0-njy raundda tapawut ýok. Takmynan 10 raunddan soň bitleriň **ýarysy** mämişi bolýar we soňky raundlarda şol derejede galýar.

---

## Diffuziýa grafigi

```
256 ┤
128 ┤        ╭──────────────────────────────  ideal: 50%
    │       ╱
  0 ┼──────╯
    0      8      16       32       48      64  raund
```

- Soňky harp habaryň **soňky** sözünde ýerleşýär, şonuň üçin tapawut şol söz ulanylýan raunda çenli **nol**.
- Soňra her raundda tapawut **iki esse** diýen ýaly köpelýär.
- Netijede takmynan **128 bit (50%)**, ýagny tötänleýin iki sanyň arasyndaky ýaly tapawut.

---

## Arhitektura

```
domain/hashing          sha256Trace (noldan, FIPS 180-4), hammingDistance, toBits
application/hashing     exploreAvalanche, tweakOneCharacter, verifyAgainstPlatform
application/ports       HashVerifier  ◀── infrastructure/WebCryptoHashVerifier
presentation            HashingLab, BitGridScene (instanced mesh), DiffusionChart (SVG)
```

- **Dogruluk:** NIST-iň resmi test wektorlary (1 000 000 "a" hem içinde) we Node `crypto` bilen 12 dürli uzynlykda deňeşdirmek.
- **Port we adapter:** brauzerde biziň netijämiz WebCrypto bilen deňeşdirilýär we ✓ nyşany görkezilýär.

---

## Demo

1. `Salam, blokçeýn!` we `Salam, blokçeýn?`: **≈120 bit** tapawutly.
2. **▶ Raundlary oýnat:** tapawudyň raundlar boýunça ýaýraýşyny synlaň.
3. Iki habary deň ediň: **0 bit**. "B = A, ýöne soňky harpy üýtgedilen" düwmesi: ýene ≈128 bit.
4. **✓ WebCrypto** nyşany: biziň SHA-256-myz brauzeriňki bilen gabat gelýär.

🔗 eliotlastdance00-art.github.io/cryptolab-3d/#/lab/hashing

---

# Sag boluň!

**Indiki laboratoriýa:** Merkle agajy.

Soraglar?
