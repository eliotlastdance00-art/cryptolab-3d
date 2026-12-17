# ADR 0006: agyr hasaplar üçin umumy `ComputeEngine`

**Ýagdaý:** kabul edildi · 2026-12-17 · issue #72

## Kontekst

Agyr hasaby esasy akymdan çykarýan ýeke zat `MiningEngine` bolup, ol diňe Bitcoin sözbaşysyny bilýärdi.
Barlanda iki mesele tapyldy:

- Worker jogap bermese (faýly ýüklenmese ýa-da ýykylsa), gözleg **hemişelik** garaşýardy.
- `cancel` workeri duruzmaýardy, diňe täze bölek bermegi bes edýärdi.

PoW labyndaky synag bolsa esasy akymda işläp, her basylanda ekrany 124–139 ms doňdurýardy
(Chromium, 8 bit × 300, bir Mac-da ölçenildi).

## Karar

- `ComputeEngine.run(task, input, onProgress)` → `{ done, cancel }`.
- Işler `COMPUTE_TASKS` sanawynda **ady bilen** durýar. Worker-e funksiýa iberip bolmaýar, diňe maglumat gidýär.
- Her iş üç netijäniň biri bilen **hökman** gutarýar: `done`, `cancelled`, `failed`. `done` promise hiç haçan reject etmeýär.
- Bir worker bir wagtda bir iş edýär. `cancel` şol workeri `terminate` bilen ýapýar. Kadaly gutaran worker indiki işe galýar.
- Worker ýok bolsa (köne brauzer, test) `InlineComputeEngine` şol bir akymda işleýär.
- `MiningEngine` porty galýar: `ChunkedMiningEngine` gözlegi `mine-chunk` işlerine bölýär. Bir bölek şowsuz bolsa, tutuş gözleg şowsuz: «tapylmady» diýmek ýalan bolardy.

## Täze iş goşmak

1. `src/application/compute/tasks.ts` sanawyna bir funksiýa goşuň: `(input, report) => netije`.
2. Ekranda `useCompute('iş-ady')` we `<ComputeStatus>` ulanyň.

Giriş we netije structured clone-dan geçmeli: ýönekeý obýekt, san, bigint. Funksiýa bolmaýar.

## Näme üçin bolýar?

- Synag wagtynda indi 50 ms-den uzyn iş ýok (şol bir ölçeg).
- Okuwçy näsazlyk habaryny görýär we täzeden synap bilýär.

## Näme üçin bolanok?

- `terminate`-den soň täze worker gerek. Ölçeg: açylyp, kiçi iş etmegi 4–17 ms.
- Ähli işiň kody bir worker faýlynda (32 kB). Uly iş goşulsa, bölmek gerek bolar.
- Çalt hasaplar (garşy mysal gözlegi iň köp 24 ms, 51% hüjüm ~10 ms) esasy akymda galdy: worker olara diňe çylşyrym goşardy.
- Telefonda ölçenilmedi: wagtlar **anyk däl**.
- Seredilen başga ýol: Comlink. Bize gerek habarlaşma iki habar görnüşi, täze baglylyk gerek däl.

## Çeşme

- `terminate`: https://developer.mozilla.org/docs/Web/API/Worker/terminate
- Structured clone: https://developer.mozilla.org/en-US/DOM/The_structured_clone_algorithm
- Uzyn iş 50 ms: https://web.dev/optimize-long-tasks/
