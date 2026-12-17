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

# 23. π-niň sanlary

## Müňlerçe san çykdy. Olaryň dogrudygyny nireden bilýäris? (#81)

---

## Alty ädim

1. **Çakla:** 96 taraply köpburçluk näçe san berýär?
2. **Gys:** π içki we daşky köpburçlugyň arasynda
3. **Boz:** dogry formula, ýalňyş jogap
4. **Çaltlandyr:** Machin formulasy, 100 000 sana çenli
5. **Barla:** şol sanlar başga formula bilen
6. **Açyk sorag:** «islendik san yzygiderligi π-de bar»

---

## Usullar deň däl

| 20 ädimden soň       | Dogry san |
| -------------------- | --------- |
| 4 − 4/3 + 4/5 − …    | 0         |
| Köpburçlugy ikeltmek | 12        |
| Machin, goşulyjy     | **29**    |

---

## Tegeleklemek duzagy

| Tarap         | Kompýuter sany | Dogry san |
| ------------- | -------------- | --------- |
| 12 288        | 3,14159261…    | 7         |
| 6 291 456     | 3,14167426…    | 3         |
| 1 610 612 736 | **0**          | 0         |

Iki deň diýen ýaly sany aýyrsaň, dogry sanlar ýok bolýar. Şonuň üçin lab bitin sanlar (BigInt) bilen hasaplaýar.

---

## Şenksiň ýalňyşy

- 707 san hasaplady, 528-nji orunda ýalňyşdy
- Labda Machin hasabyndan 377-nji goşulyjyny goýber: edil **528-nji** orunda bozulýar
- Muny başga formula bilen deňeşdirmek görkezýär

Deňeşdirme güýçli barlag, ýöne subut däl.

---

## Nädip barlandy?

| Barlag                             | Çeşme               |
| ---------------------------------- | ------------------- |
| 20 san                             | OEIS A000796        |
| 100, 1 000, 10 000 we 100 000 san  | SymPy, garaşsyz     |
| π hemişe iki köpburçlugyň arasynda | 0–60 ikeltmek testi |

100 000 san Apple M4-de 4,2 sekunt (Node). Telefonda: **anyk däl**.

---

## Açyk sorag

«Islendik san yzygiderligi π-de bar» **çaklama**: π-niň normaldygy subut edilmedi.

Gözleg tapmasa, «ýok» diýmek däl. Gözlenen san linke ýazylmaýar: ol doglan gün bolup biler.
