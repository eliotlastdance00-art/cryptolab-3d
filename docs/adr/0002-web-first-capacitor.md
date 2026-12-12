# ADR 0002: Web-first, APK Capacitor arkaly

**Ýagdaý:** kabul edildi · 2026-12-12

## Kontekst

Web hem, Android APK hem gerek. Iki aýry kod bazasyny saklamaga wagt ýok.

## Karar

Ilki web (Vite + React) gurulýar we GitHub Pages-e çykarylýar. APK [Capacitor](https://capacitorjs.com)
bilen şol `dist/`-den gurlar. `HashRouter` statiki hosting-de we WebView-da deň işleýär.

## Netijeler

- Bir kod bazasy, iki platforma.
  − Ýokary derejeli native aýratynlyklar çäkli (bize gerek däl).
