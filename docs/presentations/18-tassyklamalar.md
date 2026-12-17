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

# 18. Tassyklama we garşy mysal

## «Barlandy» bilen «subut edildi» bir zat däl (#71)

---

## Mesele: köp mysal subut däl

n² + n + 41 hemişe ýönekeý san berýärmi?

| n      | 0   | 1   | 2   | …   | 39   | **40**               |
| ------ | --- | --- | --- | --- | ---- | -------------------- |
| netije | 41  | 43  | 47  | …   | 1601 | **1681 = 41 · 41** ✗ |

40 mysal dogry çykdy, 41-njisi bozdy.

---

## Ýene bir mysal: tegelekdäki nokatlar

Nokatlary birikdirseň, tegelek näçe bölege bölünýär?

1, 2, 4, 8, 16, … **31**

«Her gezek iki esse» diýen çaklama 6-njy nokatda bozulýar.

---

## Bäş belgi

| Belgi        | Manysy                                   |
| ------------ | ---------------------------------------- |
| `proved`     | Subudy we çeşmesi bar                    |
| `checked`    | A-dan B-e çenli barlandy. **Subut däl**  |
| `refuted`    | Ýalňyş, garşy mysaly görkezilýär         |
| `conjecture` | Entek hiç kim bilenok (meselem, Collatz) |
| `myth`       | Köp gaýtalanýar, ýöne ýalňyş             |

`refuted` başdaky meýilnamada ýokdy: garşy mysal tapylan tassyklama ýer gerek boldy.

---

## Ýalňyş belgi goýup bolmaýar

```ts
type Evidence = { kind: 'refuted'; … } | { kind: 'checked'; from; upTo };
testClaim(claim, upTo): MessageResult<Evidence>
```

- Gözleg diňe `Evidence` gaýtarýar, onda `proved` **ýok**: kompilýator goýbermeýär
- Belgini söze öwürýän ýer bir: `describeStatus`
- `checked` hemişe takyk çägi we «Bu subut däl» sözüni görkezýär

---

## Takyk san

- Gözleg `BigInt` bilen: float ýalňyşlygy ýok
- Uly sanlar ekranda hem doly: `9 007 199 254 740 993` (öň `Number` tegelekläp bilerdi)
- **Näme üçin bolanok?** `BigInt` haýalrak. Şonuň üçin her tassyklamada gözlegiň iň uly möçberi bar

---

## Garaşsyz barlag

| Näme                      | Kim bilen                                                   |
| ------------------------- | ----------------------------------------------------------- |
| n² + n + 41, n = 0…120    | OEIS A005846 we SymPy                                       |
| Tegelegiň bölekleri, 1…10 | OEIS A000127 we takyk geometriýa (drob nokatlar, V − E + F) |

SymPy diňe testiň maglumatyny döredýär, saýta girmeýär.

Indiki: «Garşy mysal awçysy» laby (#73).
