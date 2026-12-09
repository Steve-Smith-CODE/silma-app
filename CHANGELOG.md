# Changelog
Formato: Keep a Changelog · SemVer. Sin tags hasta verificación.

## [Unreleased]
### Added
- Estructura inicial, prompt Stitch, tokens provisionales y cliente REST (sesión 2026-12-08).
- Exportaciones aprobadas de Google Stitch (`design/stitch/exports/{DESIGN.md, S01..S09/code.html}`) y sistema de diseño con contrastes WCAG verificados ≥ 5.68:1.
- Conversión completa a HTML5 + 10 CSS modulares Material Design 3 + ES Modules + Leaflet 1.9.4 vendorizado (`public/{index,mapa,provincias,alertas,reportes,transparencia,acerca,404}.html`, `public/css/*.css`, `public/js/**`, `public/_redirects`).
- Servidor local de desarrollo (`scripts/dev-server.mjs`, `npm run dev` / `npm run dev:fixture`) con modo vivo Open-Meteo y modo fixtures.
- 28 pruebas unitarias y de validación HTML5/CSP/seguridad (`npm test`).
### Security
- Fijados los SHA verificados de GitHub Actions en `.github/workflows/ci.yml`; añadidos `.gitleaks.toml` y `.github/dependabot.yml`.
- Eliminado Tailwind CDN y scripts/estilos inline para cumplir CSP estricto `script-src 'self'`.
