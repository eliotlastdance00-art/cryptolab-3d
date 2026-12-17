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

# 20. ComputeEngine

## Agyr hasap ekrany doňdurmaly däl (#72)

---

## Öň nähilidi?

- Agyr hasaby aýratyn akymda diňe **Bitcoin gözlegi** edýärdi
- Worker ýüklenmese, okuwçy **hemişelik** garaşýardy
- «Sakla» basylanda worker ýapylmaýardy
- PoW synagy ekrany **124–139 ms** doňdurýardy

---

## Indi

```ts
const job = useCompute('pow-experiment');
job.start({ bits: 8, trials: 300, seed: 1 });
```

Iş hökman üç görnüşde gutarýar:

| Netije      | Okuwçy näme görýär                              |
| ----------- | ----------------------------------------------- |
| `done`      | Jogap                                           |
| `cancelled` | Öňki ýagdaý                                     |
| `failed`    | «Hasaplaýyş başa barmady. Täzeden synap görüň.» |

---

## Nädip işleýär?

1. Işler ady bilen sanawda: worker-e funksiýa iberip bolmaýar
2. Bir worker, bir iş. Artykmaç işler nobata durýar
3. **Sakla** workeri derrew ýapýar, indiki işde täzesi açylýar
4. Magdan gözlegi indi şu motoryň ýönekeý bir ulanyjysy

---

## Ölçeg

| Zat                           | Öň         | Indi    |
| ----------------------------- | ---------- | ------- |
| 50 ms-den uzyn iş, PoW synagy | 124–139 ms | ýok     |
| Täze worker we kiçi iş        | –          | 4–17 ms |

Chromium, bir Mac. Telefonda **anyk däl**.

---

## Iki tarapy

**Näme üçin bolýar?** Asylma ýok, ekran doňmaýar, π laby (#74) taýýar esasda başlaýar.

**Näme üçin bolanok?** Çalt hasaplara peýdasy ýok, şonuň üçin olar öňküsi ýaly galdy.

---

## Barlag

- Nobat, ýatyrmak, ýykylmak: ýasama worker bilen birlik testleri
- Hakyky brauzerde: «Sakla»-dan soň worker sany 0
- Hakyky brauzerde: worker faýly petiklenende habar çykýar, petik açylanda gaýtadan işleýär

Jikme-jik: `docs/adr/0006-compute-engine.md`
