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

# 12. Öňünden çakla, soň barla

## P3-03 · Checkpoint-ler we meseleler

---

## Näme üçin?

| Usul                                             | Täsir (g) |
| ------------------------------------------------ | --------- |
| Ýatdan çykaryp jogap bermek (retrieval practice) | ≈ 0.50    |
| Maksatly simulýasiýa meseleleri (challenge)      | ≈ 0.41    |

- Diňe okamak ýeterlik däl: okuwçy **öňünden pikirini berkitmeli**
- Soň hakyky netije açylýar we ýalňyş pikir düzedilýär

---

## Nähili işleýär?

1. Sorag: san, hawa/ýok ýa-da saýlaw
2. **Jogaby berkit**: jogap gulplanýar, indi üýtgedip bolmaýar
3. Hasaplanan netije we düşündiriş açylýar
4. Netije `localStorage`-da saklanýar (backend ýok)

---

## Mysallar (8 laboratoriýa, 19 sorag)

| Laboratoriýa | Sorag                                          | Netije                                |
| ------------ | ---------------------------------------------- | ------------------------------------- |
| SHA-256      | Bir harp üýtgese näçe bit üýtgär?              | 108–148 kabul, hakyky san görkezilýär |
| Merkle       | Köne kök dogry galarmy?                        | Ýok                                   |
| PoW          | `0…218…` hash 0x17021709-y kanagatlandyrýarmy? | Ýok: 218 > 217                        |
| Konsensus    | 10% güýç, 6 tassyklama: < 0.1%?                | Hawa                                  |
| ZK           | Şol bir nonce: gizlin açar tapylýarmy?         | Hawa                                  |

---

## Dogry jogap elde ýazylmaýar

```ts
{
  id: 'target-0x17021709',
  kind: 'bool',
  truth: () => meetsTarget(HASH, targetFromCompact(0x17021709)),
  explain: () => 'Ýok. target = 0x021709 · 256^(0x17 − 3) …',
}
```

- Netije laboratoriýanyň öz funksiýalary bilen **hasaplanýar**
- Sorag we laboratoriýa hiç haçan biri-birine garşy gelip bilmeýär

---

## Meseleler (challenge)

- **SHA-256**: bir harpy tapawutly iki habar tapyň, hash-lary ≥ 140 bit tapawutlansyn
- **Elliptik egri**: k·G = 𝒪 bolar ýaly k tapyň (G-niň tertibi)
- Laboratoriýanyň ýagdaýy boýunça awtomatik barlanýar we ýatda saklanýar

---

## Arhitektura

```
domain       pow/compact.ts: targetFromCompact, meetsTarget
application  checkpoints/: Checkpoint, grade, answerCheckpoint (gulp)
             labs/<lab>/checkpoints.ts   ← her laboratoriýa
             ProgressRepository + loadAttempts / saveAttempt
infra        LocalStorageProgressRepository (zaýalanan maglumat süzülýär)
presentation CheckpointPanel (LabPage), ChallengeCard
```

- `Record<LabId, Checkpoint[]>`: laboratoriýa unudylsa, TypeScript ýalňyşlyk berýär
