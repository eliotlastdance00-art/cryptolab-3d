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

# 11. Ädim-ädim (step-through) motory

## P3-02 · Islendik algoritmi oýnat, sakla, yzyna aýla

---

## Näme üçin?

- Okuwçy diňe **netijäni** däl, algoritmiň **içini** görmeli
- Barlag: "işlenen mysal + kem-kemden aýyrmak" (worked example with fading) iň güýçli usullaryň biri
- Ilki seret → soň indiki ädimi çakla (#34) → soň özüň ýerine ýetir

---

## Trace: arassa maglumat

```ts
interface Step {
  id: string; // "b0.r17"
  labelKey: string; // "sha256.round" → dil saýlanýar (#46)
  state: Record<string, number | string | bigint>;
  highlight: { start: number; end: number }[];
}
```

- Domain funksiýalary `{ result, trace }` gaýtarýar
- JSON-a öwrülýär (bigint hem): URL ýagdaýy (#50) we testler üçin

---

## SHA-256 we k·G

| Algoritm       | Ädimler                                                   | Highlight                |
| -------------- | --------------------------------------------------------- | ------------------------ |
| SHA-256        | her blok: başlangyç + 64 raund + feed-forward, soň digest | raundyň okaýan W sözleri |
| double-and-add | her bit: iki esse (+G, eger bit = 1)                      | k-nyň häzirki biti       |

Test: soňky ädim = SHA-256("abc"); genesis blok → `af42031e…`

---

## Dolandyryş

- ⏮ ◀ ▶/❚❚ ▶ ⏭, süýşüriji, tizlik 1×–16×
- Klawiatura: ←/→ ädim, Space oýnat, Home/End
- `prefers-reduced-motion`: sekuntda bir ädim
- ARIA live region: her ädim ekran okaýja aýdylýar (oýnalanda dymýar)

---

## Arhitektura

```
domain      sha256Steps, scalarMultiplySteps   (arassa, dilsiz)
application exploreAvalanche.walkthroughA, exploreScalar.trace
presentation stepper/  reducer · useStepper · StepThrough · StepStatePanel · stepLabels
```

- Reducer arassa funksiýa: DOM-syz testlenýär
- Registr bahalary san görnüşinde: hex formatlamak UI-nyň işi

---

## Tizlik ölçegi

| Habar             | sha256 | sha256Steps  |
| ----------------- | ------ | ------------ |
| 3 baýt (1 blok)   | 3.4 µs | 6.6 µs (≈2×) |
| 200 baýt (4 blok) | 3.8 µs | 19 µs (≈5×)  |

- Mining trace-siz `sha256` ulanýar: hiç zat haýallamady
- Absolýut baha < 0.03 ms: göze görünmeýär
