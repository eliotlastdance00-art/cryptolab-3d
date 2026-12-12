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

# 04. Elliptik egriler

## Bitcoin-iň goly torusyň üstünde

CryptoLab 3D · 4-nji laboratoriýa

---

## Elliptik egri näme?

```
y² = x³ + ax + b        (4a³ + 27b² ≠ 0)
```

- Hakyky sanlarda bu tekiz egri çyzyk.
- Kriptografiýada egri **çäkli meýdanyň** üstünde alynýar: `𝔽ₚ = {0, 1, …, p−1}`, hemme amal `mod p` (1-nji laboratoriýa).
- Netijede egri tötänleýin ýaly ýaýran **nokatlaryň köplügi** bolýar.

**Bitcoin (secp256k1):** `y² = x³ + 7`, `p = 2²⁵⁶ − 2³² − 977`

---

## Näme üçin torus?

- `x` we `y` ikisi hem `p`-den soň **dolanýar**.
- Kwadratyň çep we sag gyralaryny birleşdirseňiz **silindr** emele gelýär.
- Ýokarky we aşaky gyralaryny hem birleşdirseňiz **torus** (donut) emele gelýär.

> 𝔽ₚ × 𝔽ₚ meýdanynyň tebigy görnüşi torus. Laboratoriýada "Tekiz ↔ Torus" düwmesi bu birleşmäni animasiýa bilen görkezýär.

---

## Nokatlary goşmak: P + Q

1. P we Q nokatlaryndan **göni çyzyk** geçirilýär: `y = λx + c (mod p)`.
2. Çyzyk egrini **üçünji** gezek `−R` nokadynda kesýär.
3. `−R` nokady şöhlelendirilýär: **R = P + Q**.

```
λ = (y₂ − y₁) / (x₂ − x₁)        (P ≠ Q, kesiji çyzyk)
λ = (3x₁² + a) / (2y₁)           (P = Q, galtaşýan çyzyk)
x₃ = λ² − x₁ − x₂,   y₃ = λ(x₁ − x₃) − y₁      (hemmesi mod p)
```

𝔽ₚ-de "göni çyzyk" **torusyň daşyny aýlanýar**. Muny 3D-de görüp bolýar.

---

## Topar

| Häsiýet        | Many                                       |
| -------------- | ------------------------------------------ |
| Birlik element | **𝒪** (tükeniksizlikdäki nokat): P + 𝒪 = P |
| Ters element   | −(x, y) = (x, −y): P + (−P) = 𝒪            |
| Assosiatiwlik  | (P + Q) + R = P + (Q + R)                  |

- Biziň egrilerimiziň tertibi **ýönekeý san** (19, 79, 109). Şonuň üçin her nokat ähli toparyň generatory.
- Testlerimiz bu häsiýetleriň **hemmesini** okuw egrisiniň ähli nokatlarynda barlaýar.

---

## k·P we diskret logarifm

**Iki esse we goş (double-and-add)** algoritmi 1-nji laboratoriýadaky square-and-multiply-yň ekizi:

```
13·G:  13 = 1101₂ → G → 3G → 6G → 13G     (4 ädim, 12 goşmagyň ýerine)
```

- **k → k·G** amaly örän çalt: 256 bitlik k üçin ~256 ädim.
- **k·G → k** amaly (diskret logarifm) bolsa adaty kompýuterler üçin amaly taýdan **mümkin däl**.

Laboratoriýada orbita `G, 2G, 3G, …` torusyň üstünde **tötänleýin ýaly** bökýär. Yzygiderlilik görünmeýär.

---

## ECDSA: gol çekmek we barlamak

|             |                                                       |
| ----------- | ----------------------------------------------------- |
| Gizlin açar | `d` (san)                                             |
| Açyk açar   | `Q = d·G` (nokat)                                     |
| Gol         | `R = k·G`, `r = x(R) mod n`, `s = k⁻¹(z + r·d) mod n` |
| Barlag      | `u₁ = z·s⁻¹`, `u₂ = r·s⁻¹`, `x(u₁G + u₂Q) ≡ r`        |

> ⚠ **k hiç haçan gaýtalanmaly däl.** Sony PlayStation 3 (2010) hemişe şol bir k ulanypdy, şonuň üçin gizlin açar iki goldan hasaplanyp tapyldy. Häzir k RFC 6979 boýunça kesgitli usulda alynýar.

---

## Dogrulygy nähili barladyk?

- **OpenSSL bilen iki ugurly deňeşdirme (secp256k1):**
  - biziň kodumyz OpenSSL-iň goluny barlaýar ✓
  - OpenSSL biziň goluňyzy kabul edýär ✓
  - açyk açar `d·G` OpenSSL-iňki bilen gabat gelýär ✓
- **Hemişelik sanlar:** secp256k1-de `2G` resmi baha bilen gabat gelýär we `n·G = 𝒪`.
- **Tapylan gowşaklyk:** kiçi toparda (n = 79) `r` diňe x-koordinatany saklaýar, şonuň üçin **ikinji bir açar** hem goly kabul edip bilýär (X we −X). Bu test bilen resmileşdirildi, secp256k1-de bolsa ähtimallygy ≈ 2⁻²⁵⁶.

---

## Arhitektura

```
domain/elliptic   makeCurve, addTrace, scalarMultiplyTrace, enumeratePoints,
                  pointOrder, sign, verify, SECP256K1           (bigint, arassa)
application       exploreCurve, exploreAddition, exploreScalar, toyEcdsa
presentation      EllipticLab (4 režim), TorusScene (tekiz ↔ torus animasiýasy)
```

Gaýtadan ulanylanlar: `mod` we `modInverse` (1-nji laboratoriýa), `sha256` (2-nji laboratoriýa).

---

## Demo

1. **P + Q:** `(5,1) + (6,3) = (10,6)`. Çyzyk torusyň daşyny aýlanýar. **Tekiz** görnüşde onuň gyralarda dolanýandygy görünýär.
2. **P = Q** (galtaşýan çyzyk) we **P + (−P) = 𝒪** (dik çyzyk).
3. **k·P:** k = 1 … 79. Orbita tötänleýin ýaly bökýär, k = n bolanda netije 𝒪.
4. **ECDSA:** gol ✓. Barlanýan habary üýtgediň: gol ✗.

🔗 eliotlastdance00-art.github.io/cryptolab-3d/#/lab/elliptic-curves

---

# Sag boluň!

**1-nji tapgyr tamamlandy ✅** · Indiki: Proof-of-Work, 51% hüjüm, nol bilim subutnamasy, kwantdan soňky kriptografiýa.

Soraglar?
