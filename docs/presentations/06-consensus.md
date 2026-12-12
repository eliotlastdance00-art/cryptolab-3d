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

# 06. Konsensus we 51% hüjüm

## Hüjümçi zynjyra ýetişip bilermi?

CryptoLab 3D · 6-njy laboratoriýa

---

## Iki gezek harçlamak (double spend)

1. Hüjümçi satyja töleýär. Töleg dogruçyl zynjyra girýär.
2. Şol bir wagtda pullary **özüne** gaýtarýan gizlin zynjyr gazýar.
3. Satyjy **z tassyklama** garaşýar, soň harydy iberýär.
4. Gizlin zynjyr dogruçyl zynjyra ýetişse, hüjümçi ony çap edýär.
5. **Iň uzyn zynjyr** düzgüni: ulgam gizlin zynjyry saýlaýar, töleg ýatyrylýar.

Sorag: hüjümçiniň hash güýji **q** bolsa, ýeňmek ähtimallygy näçe?

---

## Tötänleýin aýlanma

- Her täze blok ähtimallygy **q** bilen hüjümçiniňki, **p = 1 − q** bilen dogruçyl ulgamyňky.
- Tapawut (dogruçyl − hüjümçi) her blokda **+1 ýa-da −1** bolýar. Bu tötänleýin aýlanma.
- **Kumarçynyň weýran bolmagy:** z blok yzdan ýetişmek ähtimallygy

```
q_z = 1            (q ≥ p)
q_z = (q / p)^z    (q < p)
```

- q < ½ bolanda ähtimallyk z bilen **eksponensial** azalýar. q ≥ ½ bolanda hüjümçi hökman ýetişýär: **51% hüjüm**.

---

## Nakamoto-nyň formulasy (2008, §11)

Satyjy z blok garaşýan wagtynda hüjümçi näçe blok gazýar? Nakamoto bu sany **Puasson** paýlanyşy bilen takmynan alýar, λ = z·q/p:

```
P = 1 − Σ_{k=0..z} e^{−λ} λᵏ/k! · (1 − (q/p)^{z−k})
```

| q   | P < 0.1% üçin z |
| --- | --------------- |
| 10% | 5               |
| 30% | 24              |
| 45% | 340             |

Biziň kodumyz whitepaper-iň **ähli** tablisalaryny 7 onluk belgä çenli gaýtalaýar.

---

## Takyk formula (Grunspan & Pérez-Marco, 2017)

Hüjümçiniň öňegidişligi aslynda **otrisatel binomial** paýlanyşa eýerýär:

```
P(K = k) = C(k+z−1, k) · pᶻ · qᵏ
P = 1 − Σ_{k<z} (pᶻqᵏ − qᶻpᵏ) · C(k+z−1, k)
```

- z = 1 üçin ýönekeý netije: **P = 2q**.
- Güýçli hüjümçi üçin Nakamoto howpy **kiçeldýär**: q = 30% bolanda 24 däl-de, **32** tassyklama gerek.
- Hasaplama log giňişliginde alnyp barylýar, şonuň üçin 10⁻²⁸ ýaly ähtimallyklar hem takyk galýar.

---

## Ýaryş (3D)

![w:640](../images/lab-06-race.png)

- Ýokarda dogruçyl zynjyr, aşakda hüjümçiniň gizlin zynjyry. Ştrihli çyzyk z-nji tassyklama.
- Hüjümçi ýeňse, dogruçyl bloklar **ýetim** galýar (çal reňk).
- Her ýaryş **seed** bilen gaýtalanýar. «Bu sazlamada» hasaby ýeňişleri sanaýar.

---

## Ähtimallyk we Monte-Karlo

![w:420](../images/lab-06-probability.png)

- Log şkala: takyk (dowamly çyzyk) we Nakamoto (ştrihli). 0.1% töwekgelçilik çyzygy.
- **2000 hüjüm simulýasiýasy:** netije takyk formula bilen deňeşdirilýär, standart ýalňyşlyk (σ) hem görkezilýär.

---

## Dogrulygy nähili barladyk?

- Whitepaper-iň iki tablisasy (q = 0.1 we q = 0.3) we «P < 0.1%» tablisasy: **29 bahanyň hemmesi** gabat gelýär.
- Takyk formula ýapyk görnüş bilen 10⁻¹² takyklykda deňeşdirildi.
- 20 000 Monte-Karlo ýaryşy formuladan 4σ-dan az tapawutlanýar (3 sany q/z jübüti).
- Çäk ýagdaýlary: q = 0, q ≥ ½, z = 0, nädogry giriş maglumatlary.

---

## Arhitektura

```
domain/consensus  catchUpProbability, nakamotoProbability, exactProbability,
                  confirmationsNeeded, startRace/addBlock, simulateAttack
domain/shared     randomStep (mulberry32, arassa funksiýa)
application       exploreAttack, attackCurve, safetyTable,
                  startRaceSession/stepRace, simulateAttacks
presentation      ConsensusLab (2 režim), RaceScene, AttackChart
```

---

## Demo

1. **Ýaryş:** q = 40%, z = 3 → ▶. Käbir hüjümler başa barýar (≈ 63%).
2. q = 10%, z = 6: hüjümçi hemişe diýen ýaly yzda galýar.
3. **Ähtimallyk:** egriniň üstünde saklaň; Nakamoto bilen takyk formulanyň arasyndaky tapawut.
4. q = 55% → «hiç haçan»: tassyklama näçe köp bolsa-da, köplük hüjümçide.

🔗 eliotlastdance00-art.github.io/cryptolab-3d/#/lab/consensus

---

# Sag boluň!

Indiki: **nol bilim subutnamasy** (zero-knowledge proof).

Soraglar?
