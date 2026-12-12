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

# 03. Merkle agajy

## Million geleşik, 20 hash

CryptoLab 3D · 3-nji laboratoriýa

---

## Mesele

Blokda müňlerçe geleşik bar. Şu iki soraga jogap gerek:

1. Geleşikleriň **hiç biri üýtgedilmedimi?** Munuň üçin bir san bilen barlamak isleýäris.
2. Meniň geleşigim **blokda barmy?** Ähli blogy ýüklemän bilmek isleýäris.

Çözgüt: geleşikleri jübüt-jübütden hash-lap, bir **köke** çenli jemlemek.

---

## Gurluşy (RFC 6962)

```
                 kök = H(01 ‖ H₀₁₂₃ ‖ H₄₅)
               /                          \
     H₀₁₂₃ = H(01 ‖ H₀₁ ‖ H₂₃)        H₄₅ (geçirilýär)
       /            \                      |
   H₀₁             H₂₃                   H₄₅
   /  \            /  \                  /  \
 L₀    L₁        L₂    L₃              L₄    L₅      Lᵢ = H(00 ‖ geleşikᵢ)
```

- `00` / `01` prefiksleri ýapragy içki düwünden aýyrýar, bu **ikinji preimage** hüjüminiň öňüni alýar.
- Täk düwün bir derejä **üýtgewsiz** geçirilýär.

---

## Bitcoin bilen tapawut

|           | Bitcoin             | RFC 6962 (biziňki)      |
| --------- | ------------------- | ----------------------- |
| Hash      | SHA-256(SHA-256(x)) | SHA-256                 |
| Prefiks   | ýok                 | `00` ýaprak, `01` düwün |
| Täk düwün | **gaýtalanýar**     | geçirilýär              |

> Bitcoin-de soňky düwüniň gaýtalanmagy **CVE-2012-2459** hatasyna sebäp boldy: dürli iki geleşik sanawynyň köki birmeňzeş bolup bilýärdi.
> Biziň testimiz: `[a, b, c]` we `[a, b, c, c]` sanawlarynyň kökleri **dürli**.

---

## 1-nji häsiýet: üýtgetmegi ýüze çykarmak

- Bir geleşigi üýtgediň: **ýaprakdan köke çenli ýol** üýtgeýär.
- Diňe `log₂ n + 1` düwün üýtgeýär, galanlary şol durşuna galýar.
- Kök blok sözbaşynda saklanýar, şonuň üçin üýtgetmek blogyň hash-yny hem döwýär.

3D-de üýtgän ýol **mämişi** reňkde görkezilýär.

---

## 2-nji häsiýet: goşulma subutnamasy

Geleşigiň blokda bardygyny subut etmek üçin diňe **doganlaryň** hash-lary gerek:

```
L₂  →  H(01 ‖ L₂ ‖ L₃)  →  H(01 ‖ H₀₁ ‖ H₂₃)  →  H(01 ‖ H₀₁₂₃ ‖ H₄₅)  =  kök ✓
         dogan: L₃          dogan: H₀₁            dogan: H₄₅
```

| Geleşik sany | Subutnama   |
| ------------ | ----------- |
| 6            | 3 hash      |
| 1 000        | 10 hash     |
| 1 000 000    | **20 hash** |

Telefondaky ýeňil walýetler (**SPV**) şeýle işleýär.

---

## Arhitektura

```
domain/hashing   SHA-256 (2-nji laboratoriýadan gaýtadan ulanylýar), concatBytes
domain/merkle    buildTree, inclusionProof, verifyInclusion, changedNodes, pathToRoot
application      exploreMerkle, detectTampering, proveInclusion
presentation     MerkleLab, TreeScene (3D agaç, ýapragy basyp saýlamak)
```

- **Garaşsyz salgylanma:** RFC 6962-niň rekursiw kesgitlemesi testde aýratyn ýazyldy we 1–33 ýaprak üçin deň netije berdi.
- Her ýaprak üçin subutnama `⌈log₂ n⌉` hash-dan uzyn bolmaýar we hemişe barlanýar (n = 1…20).

---

## Demo

1. **Üýtgetmek:** `Merdan → Leýli: 2 BTC` geleşigini `200 BTC` ediň. 4 düwün mämişi bolýar we kök gabat gelmeýär.
2. **Täze köki çap et:** kök täzelenýär.
3. **Subutnama:** 3D-de bir ýapragy basyň. Ýol we doganlar görkezilýär, ädimler ✓ bilen tamamlanýar.
4. Subutnama režiminde geleşigi üýtgediň: **✗ çap edilen köke gabat gelmeýär**.

🔗 eliotlastdance00-art.github.io/cryptolab-3d/#/lab/merkle-tree

---

# Sag boluň!

**Indiki laboratoriýa:** elliptik egriler, torus üstünde.

Soraglar?
