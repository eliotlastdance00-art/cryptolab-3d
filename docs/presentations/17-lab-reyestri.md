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

# 15. Iki dil: türkmen we iňlis

# 17. Lab reýestri

## Täze lab goşmak bir setir bolmaly (#70)

---

## Mesele

Öň bir lab üçin bäş umumy faýl üýtgedilýärdi:

`Lab.ts` · `catalog.ts` · `checkpoints/catalog.ts` · `share/schemas.ts` · `labs/registry.ts`

Meýilnamada 30 töweregi täze lab bar. Her gezek bäş faýl: ýalňyşlyk we gapma-garşylyk köp bolar.

---

## Çözgüt

```
application/labs/merkle/
  exploreMerkle.ts   use case
  checkpoints.ts     soraglar (açar + hasaplanan baha)
  manifest.ts        defineLab({ id, section, difficulty, msc, checkpoints, share })
application/labs/catalog.ts
  REGISTRY = [ …, MERKLE_LAB, … ]   ← bir setir
presentation/labs/merkle/
  MerkleLab.tsx
  view.ts            defineView('merkle-tree', () => import('./MerkleLab'))
```

`LabId` elde ýazylmaýar, reýestrden gelip çykýar.

---

## Soraglar indi iki dilde

```ts
prompt: message('checkpoint.modular-arithmetic.reduce-47-12.prompt'),
truth: () => Number(mod(47n, 12n)),
explain: (truth) => message('….explain', { truth }),
```

- Jogap öňküsi ýaly **hasaplanýar**, ýazylmaýar
- 18 sorag we 2 mesele: türkmençe we iňlisçe

---

## Nädip barlandy?

| Barlag                         | Netije                                           |
| ------------------------------ | ------------------------------------------------ |
| Köne 40 tekst bilen deňeşdirme | 39 birmeňzeş; `65,536` → `65 536` (bilkastlaýyn) |
| Link shemalary we katalog      | Üýtgemedi                                        |
| 9-njy synag laby               | Bukja + bir setir + sözler ýeterlik              |
| Sözsiz lab, gaýtalanýan id     | Kompilýasiýa ýa-da test saklaýar                 |

---

## Indiki ädim

- #71: `Claim` (subut edildi / barlandy / çaklama / mif) we garşy mysal gözlegi
- Jikme-jiklikler: ADR 0005
