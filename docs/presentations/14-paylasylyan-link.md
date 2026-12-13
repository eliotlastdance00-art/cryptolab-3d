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

# 14. Paýlaşylýan link

## P3-19 · Mugallym takyk ssenariýa link berýär

---

## Näme üçin?

- Mugallym: "k = 13 bolanda 2-nji ädime serediň" diýmek isleýär
- Indi laboratoriýanyň ýagdaýy **linkde** saklanýar
- 🔗 **Linki göçür** düwmesi her laboratoriýanyň sözbaşysynda

---

## Format

```
#/lab/elliptic-curves?s=<base64url(JSON)>

{ "v": 1, "lab": "elliptic-curves",
  "params": { "mode": "scalar", "k": 13, ... },
  "step": 1, "lang": "tk", "level": "expert" }
```

- `v`: wersiýa. Köne ýa-da näbelli wersiýa bolsa, habar görkezilýär we adaty sazlamalar ulanylýar
- `lang` / `level`: #46 we #48 üçin öňünden goýlan meýdanlar

---

## Howpsuzlyk: linke ynanylmaýar

- Her laboratoriýanyň **shemasy** bar: `int(1, 1000)`, `text(200)`, `oneOf('flat','torus')`, ...
- Nädogry ýa-da näbelli parametr taşlanýar, adaty baha ulanylýar we atlary habarda görkezilýär
- Gizlin açarlar (ECDSA d, nonce, ZK gizlini) shemada **ýok**, şonuň üçin linke düşmeýär
- Link uzynlygy 4000 belgi bilen çäklendirilen

---

## Arhitektura

```
application/share   schema (ParamSpec), SHARE_SCHEMAS: Record<LabId, …>
                    encodeShareState / decodeShareState → Result
presentation/share  SharedStateProvider, useSharedParams, useShareSnapshot, ShareButton
LabPage             linki bir gezek okaýar, habary görkezýär
```

- Laboratoriýa diňe iki hook çagyrýar: başlangyç bahalar we häzirki ýagdaý
- Häzirki ýagdaý `ref`-de saklanýar: paýlaşmak goşmaça render döretmeýär

---

## Testler

- Her 8 laboratoriýa: ähli parametrler link arkaly aýlanyp, üýtgewsiz gaýdyp gelýär
- Döwük, köne wersiýaly, başga laboratoriýanyň linki bolsa, habar we adaty sazlamalar
- E2E: k = 13, 2-nji ädim → link göçür → täze sahypada şol ýagdaý açylýar
