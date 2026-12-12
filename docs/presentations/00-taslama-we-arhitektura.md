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

# CryptoLab 3D

## Blokçeýniň matematikasy, göz bilen

0-njy tapgyr: **Taslama we arhitektura**

---

## Mesele

- Blokçeýn hakda köp gürrüň edilýär, ýöne **aňyrsyndaky matematika** görünmeýär.
- Bar bolan demolar 2D we diňe "bloklar birleşýär" diýip görkezýär.
- Talyp `y² = x³ + ax + b (mod p)` formulany **ýatlaýar**, ýöne oňa **düşünmeýär**.
- Kwant kompýuterleri häzirki kriptografiýa howp salýar. Bu tema okuw programmalarynda ýok diýen ýaly.

---

## Çözgüt

Her matematiki düşünje bir **interaktiw 3D laboratoriýa**:

| #   | Laboratoriýa       | Görýän zadyňyz           |
| --- | ------------------ | ------------------------ |
| 1   | Modul arifmetika   | sagat halkasy            |
| 2   | SHA-256            | bitleriň lawinasy (kub)  |
| 3   | Merkle agajy       | köke çenli gyzarýan ýol  |
| 4   | Elliptik egriler   | torus üstünde nokatlar   |
| 5–7 | PoW, konsensus, ZK | hüjümi özüňiz edýärsiňiz |
| 8   | **Kwantdan soňky** | 3D gözenek (lattice)     |

---

## Näme üçin täze we peýdaly?

- **Görüp öwrenmek:** formulany aýlap, üýtgedip, netijesini derrew görýärsiňiz.
- **Trend:** NIST 2024-nji ýylda kwantdan soňky standartlary (ML-KEM, ML-DSA) kabul etdi we dünýä şolara geçýär.
- **Hemme ýerde:** web + Android APK, bir kod bazasy.
- **Açyk çeşme:** uniwersitet sapaklarynda erkin ulanyp bolýar.

---

## Arhitektura: Clean Architecture

```
presentation (React, 3D)  ─┐
infrastructure (saklaýyş) ─┼─▶ application (use case) ─▶ domain (arassa matematika)
```

- **Domain**: diňe matematika. React-y, 3D-ni, brauzeri bilmeýär.
- **Application**: use case-ler we portlar (interface).
- **Infrastructure**: localStorage, WebCrypto.
- **Presentation**: React + Three.js sahnalary.

> Garaşlylyk diňe **içe** gidýär.

---

## Näme üçin Clean Architecture?

1. **Test:** matematika UI-syz test edilýär (coverage ≥ 90%).
2. **Gaýtadan ulanmak:** şol bir domain web, APK we testlerde ulanylýar.
3. **Çalşyp bolýar:** 3D kitaphanasy üýtgese, matematika üýtgemeýär.
4. **Berkidilen:** düzgüni ESLint we **arhitektura testi** awtomatik barlaýar.

---

## Iş akymy: Issue → PR → Production

```
Issue #N ─▶ feat/N-at şahasy ─▶ Pull Request ─▶ CI ✅ ─▶ main ─▶ 🚀 Production
```

- Her iş GitHub **issue** bilen başlaýar.
- Her üýtgeşme **pull request** arkaly geçýär.
- `main` şahasyna giren her zat **awtomatik** GitHub Pages-e çykýar.

---

## CI/CD pipeline

| Ädim      | Gural             | Näme barlaýar                 |
| --------- | ----------------- | ----------------------------- |
| Format    | Prettier          | kod stili                     |
| Lint      | ESLint            | hatalar + arhitektura düzgüni |
| Typecheck | TypeScript strict | görnüş hatalary               |
| Unit test | Vitest + coverage | matematika dogrumy            |
| E2E       | Playwright        | production build işleýärmi    |
| Deploy    | GitHub Pages      | ulanyja çykarmak              |

---

## Meýilnama (roadmap)

- **0-njy tapgyr:** arhitektura, CI/CD, production ✅
- **1-nji tapgyr (MVP):** modul arifmetika ✅, SHA-256 ✅, Merkle ✅, elliptik egriler ✅
- **2-nji tapgyr:** PoW, 51% hüjüm, nol bilim subutnamasy, kwantdan soňky kriptografiýa
- **3-nji tapgyr:** Android APK (Capacitor) + GitHub Release

Her tapgyryň ahyrynda: **demo + prezentasiýa**.

---

# Sag boluň!

🔗 eliotlastdance00-art.github.io/cryptolab-3d
💻 github.com/eliotlastdance00-art/cryptolab-3d

Soraglar?
