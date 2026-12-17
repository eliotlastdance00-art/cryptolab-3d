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

# 21. π näme üçin hemişelik?

## Görmek → bozmak → subut etmek → şerti aýyrmak (#74)

---

## Alty ädim

1. **Çakla:** tegelek ulalsa, töwerek ÷ diametr näme bolar?
2. **Ulalt:** ölçegi özüň et
3. **Boz:** «π diňe tegelekde çykýar»
4. **Teorema:** C = πd, belgisi we çeşmesi bilen
5. **Subut:** ädimleri tertibe sal
6. **Sfera:** «tekizlikde» diýen şerti aýyr

Hiç bir ädim gulplanmaýar.

---

## Ölçeg hakyky

Daşynyň uzynlygy 720 kiçi bölekden jemlenýär.

`C = πd` formulasyny ulansak, π-ni π bilen subut eden bolardyk.

---

## «Diňe tegelekde π» ýalňyş

| Şekil                   | Daşy ÷ iň uly ini |
| ----------------------- | ----------------- |
| Üçburçluk               | 3                 |
| Kwadrat                 | 2√2 ≈ 2,8284      |
| Ellips                  | görnüşine bagly   |
| **Reuleaux üçburçlugy** | **π**             |

Barbier teoremasy: ini hemişelik islendik şekilde şeýle.

---

## Subut nirede kyn?

«Ähli tegelek meňzeş» ýeterlik däl: egri çyzygyň **uzynlygy näme**?

**Kesgitleme:** içinden çyzylan köpburçluklaryň perimetrleriniň iň kiçi ýokarky çägi.

Soň: r esse ulalt → her köpburçluk r esse → çäk r esse → r gysgalýar.

Çeşme: D. Richeson, [arXiv 1303.0904](https://arxiv.org/abs/1303.0904)

---

## Subut gurujy

- 7 dogry ädim we 1 ýalňyş ädim
- Dogry tertip birnäçe: hemmesi kabul edilýär
- Ýalňyşyň **ýerini** aýdýar, jogaby aýtmaýar
- Düwmeler bilen işleýär: klawiatura, barmak, syçanjyk

Beýleki lablar hem ulanyp biler: `ProofBuilder` we `checkProof`.

---

## Şerti aýyr: sfera

Radiusy üstünden ölçesek: gatnaşyk = π · sin(x) ÷ x

| Tegelek        | Gatnaşyk    |
| -------------- | ----------- |
| Örän kiçi      | π-e ýakyn   |
| Ekwator        | **takyk 2** |
| Beýleki polýus | 0           |

Sferada ulaltmak ýok, şonuň üçin subut ol ýerde işlemeýär.

---

## Barlag

- 5040 tertibiň hemmesi garaşsyz barlag bilen deňeşdirildi
- 21 gatnaşyk SymPy bilen deňeşdirildi, π-niň özi OEIS A000796 bilen
- Brauzerde: 3D sfera, klawiatura bilen iňlisçe subut, 320 px

**Näme üçin bolanok?** Erkin ýazylan subudy barlap bilmeýäris, diňe taýýar ädimleri.

π-niň sifrleri aýratyn lab bolar (#81).
