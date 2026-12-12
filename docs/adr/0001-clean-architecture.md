# ADR 0001: Clean Architecture

**Ýagdaý:** kabul edildi · 2026-12-12

## Kontekst

Taslama köp laboratoriýadan ybarat, her biriniň öz matematikasy bar. Matematika UI bilen
garyşsa, ony test etmek kyn bolýar, 3D kitaphanasy çalşylanda bolsa hemme zat döwülýär.

## Karar

Dört gatlak: domain → application → infrastructure/presentation. Garaşlylyk diňe içe
tarap gidýär. Düzgüni ESLint we arhitektura testi berkidýär.

## Netijeler

- Matematika 100% diýen ýaly unit test bilen örtülýär.
- Şol bir domain kody web we Android-da ulanylýar.
  − Başda has köp faýl we interface bolýar.
