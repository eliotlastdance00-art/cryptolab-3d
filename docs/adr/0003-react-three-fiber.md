# ADR 0003: Three.js + React Three Fiber

**Ýagdaý:** kabul edildi · 2026-12-12

## Kontekst

3D wizualizasiýa brauzerde we telefonda ýeňil işlemeli.

## Karar

Three.js (WebGL) we React Three Fiber (deklaratiw 3D), kömekçi hökmünde drei.
3D sahnalar `lazy()` bilen ýüklenýär we aýry chunk-a bölünýär.

## Netijeler

- 3D sahna hem React komponenti, ýagny state we UI bilen aňsat baglanýar.
  − Bundle ululygy (~1 MB three). Ony aýry chunk we lazy ýükleme arkaly azaldýarys.
