# Changelog
Formato: Keep a Changelog · SemVer. Sin tags hasta verificación.

## [2.0.0] - 2026-12-09
### Added
- Polígonos provinciales oficiales de Ayacucho (`public/assets/geojson/ayacucho-provincias.geojson`, MINAM/INEI) con capa coroplética interactiva en Leaflet (`map-controller.js`).
- Integración de `GET /api/v2/analisis`: curva horaria 24 h estilo Google Weather, serie temporal real de 14 días (7 pasados + 7 pronóstico) con referencias P90/P95, tarjeta multipunto de 3 pisos altitudinales y contexto hidrológico (72 h, ERA5 1991–2020, NOAA CPC ONI ENSO y enlaces oficiales a SENAMHI/INDECI/CENEPRED).
- Ampliación de pruebas (`31/31` PASS) cubriendo `/api/v2/analisis`, GeoJSON provincial y `setPolygons`.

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
