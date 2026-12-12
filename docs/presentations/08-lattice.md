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

# 08. Kwantdan soňky kriptografiýa

## Gözenekler, LWE we Shor algoritmi

CryptoLab 3D · 8-nji laboratoriýa

---

## Kwant howpy

- Bitcoin/Ethereum gollary **ECDSA** we **Schnorr** ulanýar (4-nji we 7-nji laboratoriýalar). Olaryň howpsuzlygy diskret logarifmiň kynlygyna esaslanýar.
- **Shor algoritmi** (1994) kwant kompýuterinde periody tapýar. Diskret logarifm we RSA faktorlara dagytmak periody tapmaga getirilýär, şonuň üçin olar **polinomial** wagtda döwülýär.
- Çözgüt: kwant kompýuterine hem kyn bolan başga mesele saýlamak. Esasy dalaşgär **gözenekler**.
- NIST 2024: **ML-KEM** (Kyber, FIPS 203) we **ML-DSA** (Dilithium, FIPS 204). Ikisi hem gözenek esasly.

---

## Gözenek näme?

```
L = { c₁b₁ + c₂b₂ + c₃b₃ : cᵢ ∈ ℤ }
```

- Bazis wektorlarynyň ähli **bitin** kombinasiýalary.
- Bir gözenegiň köp bazisi bar: `B′ = U·B`, bu ýerde U bitin we `det U = ±1` (unimodulýar).
- Göwrüm `|det B|` üýtgemeýär (biziň mysalymyzda 30). Ýöne bazisiň **görnüşi** düýpgöter tapawutlanýar.

---

## Gowy we erbet bazis

![w:480](../images/lab-08-good.png) ![w:480](../images/lab-08-bad.png)

|                    | Gowy                       | Erbet                       |
| ------------------ | -------------------------- | --------------------------- |
| wektorlar          | (3,1,0), (−1,3,0), (0,0,3) | (3,11,3), (4,18,6), (1,7,6) |
| Hadamard gatnaşygy | 1.000                      | 0.242                       |

---

## Iň ýakyn nokat meselesi (CVP)

- Berlen nokada gözenegiň iň ýakyn nokadyny tapmaly.
- **Babai tegelekleme:** nokady bazisde ýazyp, koordinatalary tegeleklemek.
  - Gowy bazis bilen iň ýakyn nokat tapylýar ✓
  - Erbet bazis bilen köplenç uzakdaky nokat çykýar ✗
- **Gapyçyk (trapdoor):** gowy bazis gizlin açar, erbet bazis açyk açar (GGH, 1997).
- 3 ölçegde **LLL** erbet bazisi aňsatlyk bilen düzedýär. Ýüzlerçe ölçegde bolsa iň gowy belli algoritmler (kwant algoritmleri hem) eksponensial wagt talap edýär.

---

## Learning With Errors (Regev, 2005)

```
gizlin  s ∈ ℤqⁿ
açyk    A (m×n),  b = A·s + e  (mod q),   eᵢ kiçi ses
```

- **Sessiz** (e = 0) ýagdaýda bu adaty çyzykly deňlemeler ulgamy: Gauss usuly s-i derrew tapýar.
- **Ses bilen** bolsa s-i tapmak LWE meselesidir. Ol gözenekdäki iň ýakyn nokat meselesine getirilýär.
- Laboratoriýada: ses = 0 bolanda hüjüm s-i tapýar, ses > 0 bolanda şowsuz bolýar.

---

## Regev şifrlemesi

```
şifrle μ ∈ {0,1}:  S tötänleýin setirler
    u = Σ aᵢ,   v = Σ bᵢ + μ·⌊q/2⌋
aç:  d = v − ⟨u, s⟩ = Σ eᵢ + μ·⌊q/2⌋
```

![w:420](../images/lab-08-lwe.png)

- d ℤ₉₇ sagadynda görkezilýär (1-nji laboratoriýa). 0 töweregi bit 0, 48 töweregi bit 1.
- Ses jemi q/4-den kiçi bolsa, açmak hemişe dogry. Ses köpelse, bitler ýalňyş açylýar: **howpsuzlyk bilen ygtybarlylygyň arasyndaky deňagramlylyk**.

---

## Dogrulygy nähili barladyk?

- Unimodulýar çalyşmada göwrüm saklanýar, iki bazis hem **birmeňzeş nokatlary** berýär.
- LLL: netije şol gözenegiň bazisi, Hadamard gatnaşygy > 0.9.
- Babai: gowy bazis bilen 200 synagyň > 90%-i dogry, erbet bazis bilen < 50%-i.
- `closestVector` 13³ nokatlyk doly gözleg bilen gabat gelýär.
- LWE: 300 bit ses ≤ 2 bilen hemmesi dogry açyldy, ses 20 bilen ýalňyşlar bar. Gauss usuly diňe e = 0 bolanda üstünlikli.

---

## Arhitektura

```
domain/lattice   determinant, transformBasis, hadamardRatio, lll,
                 babaiRound, closestVector, pointsInBox,
                 lweKeyGen, lweEncrypt, lweDecrypt, solveLinearMod
application      viewBasis, scrambleBasis, solveCvp,
                 lweSetup, sendBit, noiseExperiment, linearAttack
presentation     LatticeLab, LatticeScene, NoiseClockScene
```

Gaýtadan ulanylanlar: `modInverse` (1-nji laboratoriýa), seed-li PRNG.

---

## Demo

1. **Gowy bazis** → täze nyşana: Babai ✓.
2. **Erbet bazis**: göwrüm şol bir (30), ýöne Babai ✗. Gyzyl çyzyk uzakdaky nokada barýar.
3. **LLL** → bazis ýene gowy bolýar (3 ölçegde aňsat!).
4. **LWE:** bit 1-i şifrle, sagatda d 48 töwereginde. Ses 0 → Gauss hüjümi s-i tapýar. Ses 24 → ýalňyşlar.

🔗 eliotlastdance00-art.github.io/cryptolab-3d/#/lab/post-quantum

---

# Sag boluň!

**2-nji tapgyr tamamlandy ✅** · Indiki: Android APK.

Soraglar?
